// Implémentation du protocole "Server List Ping" de Minecraft Java Edition
// (le même échange que la liste des serveurs multijoueur du jeu).
// Référence : https://minecraft.wiki/w/Java_Edition_protocol/Server_List_Ping
import net from 'net';
import dns from 'dns/promises';

// Version de protocole de Minecraft 1.20.1
const PROTOCOL_VERSION = 763;
const DEFAULT_PORT = 25565;
const DEFAULT_TIMEOUT = 5000;

// --- Encodage / décodage VarInt -------------------------------------------

export function encodeVarInt(value) {
  const bytes = [];
  let v = value >>> 0; // traiter comme un entier non signé 32 bits
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (v !== 0);
  return Buffer.from(bytes);
}

// Renvoie { value, size } ou null si le buffer ne contient pas encore le VarInt complet.
export function decodeVarInt(buffer, offset = 0) {
  let value = 0;
  let size = 0;
  while (true) {
    if (offset + size >= buffer.length) return null;
    const byte = buffer[offset + size];
    value |= (byte & 0x7f) << (7 * size);
    size++;
    if ((byte & 0x80) === 0) break;
    if (size >= 5) throw new Error('VarInt trop long');
  }
  return { value: value | 0, size };
}

function encodeString(str) {
  const data = Buffer.from(str, 'utf-8');
  return Buffer.concat([encodeVarInt(data.length), data]);
}

function buildPacket(packetId, payload = Buffer.alloc(0)) {
  const body = Buffer.concat([encodeVarInt(packetId), payload]);
  return Buffer.concat([encodeVarInt(body.length), body]);
}

// Extrait un paquet complet du buffer : { packetId, data, totalSize } ou null s'il est incomplet.
function readPacket(buffer) {
  const length = decodeVarInt(buffer, 0);
  if (!length) return null;
  const total = length.size + length.value;
  if (buffer.length < total) return null;
  const id = decodeVarInt(buffer, length.size);
  return {
    packetId: id.value,
    data: buffer.subarray(length.size + id.size, total),
    totalSize: total
  };
}

// --- MOTD -------------------------------------------------------------------

// Le MOTD peut être une simple chaîne ou un composant de chat JSON ({ text, extra: [...] }).
export function motdToText(description) {
  const flatten = (node) => {
    if (node == null) return '';
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(flatten).join('');
    let out = typeof node.text === 'string' ? node.text : '';
    if (!out && typeof node.translate === 'string') out = node.translate;
    if (Array.isArray(node.extra)) out += node.extra.map(flatten).join('');
    return out;
  };
  return flatten(description)
    .replace(/§[0-9a-fk-orx]/gi, '') // codes couleur / format hérités
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

// --- Résolution SRV ---------------------------------------------------------

// Comme le client Minecraft : si l'adresse est un nom de domaine sans port explicite,
// on cherche un enregistrement DNS _minecraft._tcp.<domaine>.
async function resolveSrv(host, port) {
  if (port !== DEFAULT_PORT || net.isIP(host)) return { host, port };
  try {
    const records = await dns.resolveSrv(`_minecraft._tcp.${host}`);
    if (records && records.length > 0) {
      records.sort((a, b) => a.priority - b.priority || b.weight - a.weight);
      return { host: records[0].name, port: records[0].port };
    }
  } catch {
    // Pas d'enregistrement SRV : on garde l'adresse telle quelle.
  }
  return { host, port };
}

// --- Ping -------------------------------------------------------------------

/**
 * Interroge un serveur Minecraft et renvoie son statut réel.
 * Résultat en ligne : { online: true, ping, players: { online, max, sample }, motd, version, favicon }
 * Résultat hors ligne : { online: false, ping: -1, error }
 */
export async function pingMinecraftServer(host, port = DEFAULT_PORT, { timeout = DEFAULT_TIMEOUT } = {}) {
  const requestedHost = (host || '').trim();
  const requestedPort = parseInt(port, 10) || DEFAULT_PORT;
  if (!requestedHost) {
    return { online: false, ping: -1, error: 'Aucune adresse de serveur configurée' };
  }

  const target = await resolveSrv(requestedHost, requestedPort);

  return new Promise((resolve) => {
    const socket = new net.Socket();
    let buffer = Buffer.alloc(0);
    let status = null;
    let statusLatency = -1;
    let pingSentAt = 0;
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(result);
    };

    const fail = (error) => finish({ online: false, ping: -1, error });

    // Si le statut est reçu mais que le pong n'arrive pas, on renvoie quand même le statut.
    const finishWithStatus = (ping) => finish(buildResult(status, ping));

    const timer = setTimeout(() => {
      if (status) finishWithStatus(statusLatency);
      else fail('Délai d\'attente dépassé');
    }, timeout);

    socket.setNoDelay(true);

    socket.on('error', (err) => {
      if (status) return finishWithStatus(statusLatency);
      if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') fail('Adresse du serveur introuvable');
      else fail('Serveur hors-ligne');
    });

    socket.on('close', () => {
      if (status) finishWithStatus(statusLatency);
      else fail('Connexion fermée par le serveur');
    });

    socket.connect(target.port, target.host, () => {
      // 1. Handshake (état suivant = 1 : status). On annonce l'adresse demandée par le joueur.
      const portBuf = Buffer.alloc(2);
      portBuf.writeUInt16BE(requestedPort);
      const handshake = buildPacket(0x00, Buffer.concat([
        encodeVarInt(PROTOCOL_VERSION),
        encodeString(requestedHost),
        portBuf,
        encodeVarInt(1)
      ]));
      // 2. Status Request
      const statusRequest = buildPacket(0x00);
      pingSentAt = Date.now();
      socket.write(Buffer.concat([handshake, statusRequest]));
    });

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      try {
        let packet;
        while ((packet = readPacket(buffer))) {
          buffer = buffer.subarray(packet.totalSize);

          if (!status && packet.packetId === 0x00) {
            // 3. Status Response : chaîne JSON
            statusLatency = Date.now() - pingSentAt;
            const strLen = decodeVarInt(packet.data, 0);
            const json = packet.data.subarray(strLen.size, strLen.size + strLen.value).toString('utf-8');
            status = JSON.parse(json);

            // 4. Ping Request pour mesurer la latence réelle
            const payload = Buffer.alloc(8);
            payload.writeBigInt64BE(BigInt(Date.now()));
            pingSentAt = Date.now();
            socket.write(buildPacket(0x01, payload));
          } else if (status && packet.packetId === 0x01) {
            // 5. Pong
            finishWithStatus(Date.now() - pingSentAt);
          }
        }
      } catch (err) {
        if (status) finishWithStatus(statusLatency);
        else fail('Réponse du serveur invalide');
      }
    });
  });
}

function buildResult(status, ping) {
  const players = status.players || {};
  return {
    online: true,
    ping,
    players: {
      online: Number.isFinite(players.online) ? players.online : 0,
      max: Number.isFinite(players.max) ? players.max : 0,
      sample: Array.isArray(players.sample) ? players.sample.map((p) => p.name).filter(Boolean) : []
    },
    motd: motdToText(status.description),
    version: status.version?.name || '',
    favicon: typeof status.favicon === 'string' ? status.favicon : null
  };
}
