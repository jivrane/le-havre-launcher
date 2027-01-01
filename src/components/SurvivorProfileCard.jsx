import React from 'react';
import { LogOut, User } from 'lucide-react';
import SkinHead from './SkinHead';

export default function SurvivorProfileCard({
  user,
  skin = null,
  onLogout,
  isStaff = false,
  useStaffPack = true,
  onStaffPackChange,
  disabled = false
}) {
  if (!user) {
    return (
      <div className="profile">
        <div className="avatar avatar-empty"><User size={28} /></div>
        <div>
          <div className="profile-name">Non connecté</div>
          <div className="muted">Compte Microsoft requis</div>
        </div>
      </div>
    );
  }

  const packButton = (label, value) => (
    <button
      type="button"
      onClick={() => onStaffPackChange?.(value)}
      disabled={disabled}
      aria-pressed={useStaffPack === value}
    >
      {label}
    </button>
  );

  return (
    <div className="profile">
      <div className="avatar"><SkinHead skin={skin} username={user.username} /></div>
      <div className="profile-text">
        <div className="profile-row">
          <span className="profile-name" title={user.username}>{user.username}</span>
          <button onClick={onLogout} className="icon-btn" title="Se déconnecter" aria-label="Se déconnecter">
            <LogOut size={15} />
          </button>
        </div>
        {isStaff ? (
          <div className="segment segment-small" role="group" aria-label="Modpack au prochain lancement" title="Modpack au prochain lancement">
            {packButton('Pack joueur', false)}
            {packButton('Pack staff', true)}
          </div>
        ) : (
          <div className="muted">Compte vérifié</div>
        )}
      </div>
    </div>
  );
}
