import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { messageFromError } from '../services/api';
import { UserRound, LockKeyhole, ShieldCheck, Eye, EyeOff } from 'lucide-react';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [profileStatus, setProfileStatus] = useState(null);
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [busyProfile, setBusyProfile] = useState(false);
  const [busyPassword, setBusyPassword] = useState(false);

  const update = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setProfileStatus({ type: 'error', text: 'Full name must be between 2 and 60 characters.' });
      return;
    }
    setProfileStatus(null);
    setBusyProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', { name: trimmed });
      updateUser(data.user);
      setName(data.user.name);
      setProfileStatus({ type: 'success', text: 'Your profile has been updated.' });
    } catch (err) {
      setProfileStatus({ type: 'error', text: messageFromError(err) });
    } finally {
      setBusyProfile(false);
    }
  };

  const password = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordStatus({ type: 'error', text: 'Current password is required.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordStatus({ type: 'error', text: 'New password must be between 8 and 128 characters.' });
      return;
    }
    if (newPassword !== confirm) {
      setPasswordStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordStatus({ type: 'error', text: 'New password must be different from your current password.' });
      return;
    }
    setPasswordStatus(null);
    setBusyPassword(true);
    try {
      const { data } = await api.patch('/auth/password', { currentPassword, newPassword });
      setPasswordStatus({ type: 'success', text: data.message });
      setCurrent('');
      setNew('');
      setConfirm('');
    } catch (err) {
      setPasswordStatus({ type: 'error', text: messageFromError(err) });
    } finally {
      setBusyPassword(false);
    }
  };

  return (
    <div className="profile-grid">
      <section className="panel profile-panel">
        <div className="profile-section-head">
          <span className="profile-section-icon"><UserRound size={19} /></span>
          <div>
            <h2>Personal information</h2>
            <p className="muted small">Update the details associated with your account.</p>
          </div>
        </div>

        <div className="profile-identity">
          <span className="large-avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
          <div>
            <b>{user?.name}</b>
            <small>{user?.email}</small>
          </div>
        </div>

        {profileStatus && (
          <div className={profileStatus.type === 'success' ? 'success-message' : 'alert'} role="status">
            {profileStatus.text}
          </div>
        )}

        <form className="profile-form" onSubmit={update} noValidate>
          <label>
            Full name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Your full name"
            />
          </label>
          <label>
            Email address
            <input value={user?.email || ''} disabled />
            <small className="field-hint">Email address cannot be changed here.</small>
          </label>
          <button className="btn btn-primary" disabled={busyProfile}>
            {busyProfile ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </section>

      <section className="panel profile-panel">
        <div className="profile-section-head">
          <span className="profile-section-icon purple"><LockKeyhole size={19} /></span>
          <div>
            <h2>Change password</h2>
            <p className="muted small">Choose a strong password you don't use elsewhere.</p>
          </div>
        </div>

        {passwordStatus && (
          <div className={passwordStatus.type === 'success' ? 'success-message' : 'alert'} role="status">
            {passwordStatus.text}
          </div>
        )}

        <form className="profile-form" onSubmit={password} noValidate>
          <label>
            <span className="label-row">
              <span>Current password</span>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setShowPasswords((prev) => !prev)}
              >
                {showPasswords ? <><EyeOff size={12} /> Hide</> : <><Eye size={12} /> Show</>}
              </button>
            </span>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <label>
            New password
            <input
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNew(e.target.value)}
              maxLength={128}
              autoComplete="new-password"
            />
            <small className="field-hint">At least 8 characters.</small>
          </label>
          <label>
            Confirm new password
            <input
              type={showPasswords ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              maxLength={128}
              autoComplete="new-password"
            />
          </label>
          <button className="btn btn-primary" disabled={busyPassword}>
            {busyPassword ? 'Updating...' : 'Update password'}
          </button>
        </form>

        <div className="security-note">
          <ShieldCheck size={17} />
          <span>Your tasks are private. Only your signed-in account can access them.</span>
        </div>
      </section>
    </div>
  );
}
