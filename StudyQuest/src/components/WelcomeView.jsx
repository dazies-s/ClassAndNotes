import { useState } from 'react';

// Feature highlights shown on the Welcome screen before signing in.
const WELCOME_FEATURES = [
  {
    id: 'progress',
    title: 'Study Set Progress',
    description: 'Create sets, play through questions and matching cards, and watch your mastery climb.'
  },
  {
    id: 'shop',
    title: 'Coins & Cosmetic Shop',
    description: 'Earn coins from studying and unlock avatars and borders for your profile.'
  },
  {
    id: 'streaks',
    title: 'Daily Streaks',
    description: 'Log in each day to grow your streak—miss a day and it resets.'
  }
];

// WelcomeView handles signing in (POST /api/auth/login) or creating a new
// account (POST /api/auth/register) and passes the user profile back to App.jsx.
export default function WelcomeView({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleSwitchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setErrorMessage('Please enter a username.');
      return;
    }

    if (password.length < 4) {
      setErrorMessage('Password must be at least 4 characters.');
      return;
    }

    let endpoint = '/api/auth/login';
    if (mode === 'register') {
      endpoint = '/api/auth/register';
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUsername,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        let fallbackError = 'Could not sign in.';
        if (mode === 'register') {
          fallbackError = 'Could not create account.';
        }
        let message = fallbackError;
        if (data && data.error) {
          message = data.error;
        }
        setErrorMessage(message);
        return;
      }

      if (onAuthenticated) {
        onAuthenticated(data);
      }
    } catch (err) {
      setErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  let cardHeading = 'Log In to Your Account';
  let submitButtonLabel = 'Log In to StudyQuest';
  let helperText = 'Enter your username and password to load your sets, coins, and streak.';

  if (mode === 'register') {
    cardHeading = 'Create a New Account';
    submitButtonLabel = 'Create Account & Start';
    helperText = 'Pick a unique username and a password of at least 4 characters.';
  }

  let loginTabClass = 'nav-btn';
  if (mode === 'login') {
    loginTabClass = 'nav-btn nav-btn--active';
  }

  let registerTabClass = 'nav-btn';
  if (mode === 'register') {
    registerTabClass = 'nav-btn nav-btn--active';
  }

  let activeSubmitLabel = submitButtonLabel;
  if (submitting) {
    activeSubmitLabel = 'Please wait...';
  }

  return (
    <div className="welcome-layout">
      <section className="welcome-hero">
        <span className="welcome-tag">Play Games, Learn More!</span>
        <h1>Welcome to StudyQuest!</h1>
        <p className="muted-text welcome-lead">
          Turn your study sets into games where every session
          builds mastery and tracks your own progress.
        </p>

        <div className="welcome-features">
          {WELCOME_FEATURES.map(feature => (
            <div key={feature.id} className="view-card welcome-feature-card">
              <h3>{feature.title}</h3>
              <p className="muted-text">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="view-card welcome-auth-card">
        <div className="welcome-mode-tabs">
          <button
            type="button"
            onClick={() => handleSwitchMode('login')}
            className={loginTabClass}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('register')}
            className={registerTabClass}
          >
            Create Account
          </button>
        </div>

        <h2>{cardHeading}</h2>
        <p className="muted-text">{helperText}</p>

        <form onSubmit={handleSubmit} className="welcome-form">
          <div className="form-group">
            <label htmlFor="welcome-username">Username</label>
            <input
              id="welcome-username"
              type="text"
              value={username}
              onChange={event => setUsername(event.target.value)}
              placeholder="Enter your username"
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="welcome-password">Password</label>
            <input
              id="welcome-password"
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              placeholder="Enter your password"
              disabled={submitting}
            />
          </div>

          {errorMessage && (
            <p role="alert" className="error-banner">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn--md btn--green welcome-submit-btn"
          >
            {activeSubmitLabel}
          </button>
        </form>
      </section>
    </div>
  );
}