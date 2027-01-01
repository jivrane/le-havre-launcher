import net from 'net';

const MAX_RESPONSE = 4 * 1024 * 1024; // Forge joint la liste des mods à sa réponse

function varInt(value) {
  const bytes = [];
  let v = value >>> 0;
  do {
    bytes.push((v & 0x7f) | (v > 0x7f ? 0x80 : 0));
    v >>>= 7;
  } while (v);
  return Buffer.from(bytes);
}

// Renvoie { value, next }, ou null s'il manque des octets
function readVarInt(buffer, offset) {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    if (offset + i >= buffer.length) return null;
    const byte = buffer[offset + i];
    value |= (byte & 0x7f) << (7 * i);
    if (!(byte & 0x80)) return { value: value >>> 0, next: offset + i + 1 };
  }
  throw new Error('Réponse invalide');
}

const packet = (...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([varInt(body.length), body]);
};

// Réponse complète → objet JSON ; null tant qu'il manque des données
function parseStatus(buffer) {
  const length = readVarInt(buffer, 0);
  if (!length) return null;
  if (length.value > MAX_RESPONSE) throw new Error('Réponse trop longue');
  if (buffer.length < length.next + length.value) return null;
  const id = readVarInt(buffer, length.next);
  if (id?.value !== 0) throw new Error('Réponse invalide');
  const text = readVarInt(buffer, id.next);
  return JSON.parse(buffer.toString('utf-8', text.next, text.next + text.value));
}

// Statut d'un serveur Minecraft (même échange que la liste multijoueur du jeu).
// Les noms des joueurs ne sont volontairement pas transmis : ils trahiraient le staff en vanish
// et les comptes derrière les pseudos RP.
export function pingServer(host, port, timeout = 5000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let received = Buffer.alloc(0);
    let ping = -1;
    const startTime = Date.now();

    const finish = (result) => {
      clearTimeout(timer);
      socket.destroy();
      resolve(result);
    };
    const fail = (error) => finish({ online: false, ping: -1, error });
    const timer = setTimeout(() => fail("Délai d'attente dépassé"), timeout);

    socket.on('error', () => fail('Serveur hors-ligne'));
    socket.on('close', () => fail('Serveur hors-ligne'));
    socket.on('data', (chunk) => {
      received = Buffer.concat([received, chunk]);
      try {
        const status = parseStatus(received);
        if (!status) return;
        finish({
          online: true,
          ping,
          players: { online: Number(status.players?.online) || 0, max: Number(status.players?.max) || 0 }
        });
      } catch {
        fail('Réponse du serveur illisible');
      }
    });

    socket.connect(port, host, () => {
      ping = Date.now() - startTime;
      const name = Buffer.from(host, 'utf-8');
      const portBytes = Buffer.alloc(2);
      portBytes.writeUInt16BE(port);
      // Poignée de main (protocole 763 = 1.20.1, état suivant 1 = statut), puis demande de statut
      socket.write(packet(varInt(0), varInt(763), varInt(name.length), name, portBytes, varInt(1)));
      socket.write(packet(varInt(0)));
    });
  });
}
