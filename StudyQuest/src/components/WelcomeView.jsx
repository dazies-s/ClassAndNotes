import { useState } from 'react';

// Cards highlighting StudyQuest's core features on the landing screen before sign-in.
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

// WelcomeView renders where users either
// sign in (POST /api/auth/login) or register a new account (POST /api/auth/register),
// passing the authenticated user profile back to App.jsx.
export default function WelcomeView({ onAuthenticated }) {
  // Controls whether the card is in 'login' or 'register' mode.
  const [mode, setMode] = useState('login');
  // Stores the controlled username input value.
  const [username, setUsername] = useState('');
  // Stores the controlled password input value.
  const [password, setPassword] = useState('');
  // Holds form validation or server error messages to show in the alert banner.
  const [errorMessage, setErrorMessage] = useState('');
  // Tracks whether an auth request is currently is going to disable inputs and show loading text.
  const [submitting, setSubmitting] = useState(false);

  // Switches between login and registration modes and clears any previous error message.
  function handleSwitchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage('');
  }

  // Validates the username and password inputs, sends the credentials to /api/auth/login
  // or /api/auth/register, and notifies App.jsx via onAuthenticated on success.
  async function handleSubmit(event) {
    event.preventDefault();

    // Trims whitespace from username and ensure it is non-empty.
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setErrorMessage('Please enter a username.');
      return;
    }

    // Enforce a minimum 4-character password length before sending the request.
    if (password.length < 4) {
      setErrorMessage('Password must be at least 4 characters.');
      return;
    }

    // Pick the backend authentication endpoint matching the active mode tab.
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

      // Surface a backend error message if present, or fall back to a mode-specific message.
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

      // Pass the returned user profile up to App.jsx to enter the signed-in app.
      if (onAuthenticated) {
        onAuthenticated(data);
      }
    } catch (err) {
      // Handle network failures or unreachable backend server errors.
      setErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      // Always re-enable the form once the request finishes.
      setSubmitting(false);
    }
  }

  // Customize card heading, submit button text, and helper instructions based on auth mode.
  let cardHeading = 'Log In to Your Account';
  let submitButtonLabel = 'Log In to StudyQuest';
  let helperText = 'Enter your username and password to load your sets, coins, and streak.';

  if (mode === 'register') {
    cardHeading = 'Create a New Account';
    submitButtonLabel = 'Create Account & Start';
    helperText = 'Pick a unique username and a password of at least 4 characters.';
  }

  // Highlight the active mode tab button ('Log In' vs. 'Create Account').
  let loginTabClass = 'nav-btn';
  if (mode === 'login') {
    loginTabClass = 'nav-btn nav-btn--active';
  }

  let registerTabClass = 'nav-btn';
  if (mode === 'register') {
    registerTabClass = 'nav-btn nav-btn--active';
  }

  // Swap button text to a waiting message while the request is submitting.
  let activeSubmitLabel = submitButtonLabel;
  if (submitting) {
    activeSubmitLabel = 'Please wait...';
  }

  return (
    <div className="welcome-layout">
      {/* Left hero section introducing StudyQuest and its three core gameplay features */}
      <section className="welcome-hero">
        <span className="welcome-tag">Play Games, Learn More!</span>
        <h1>Welcome to StudyQuest!</h1>
        <p className="muted-text welcome-lead">
          Turn your study sets into games where every session
          builds mastery and tracks your own progress.
        </p>

        {/* Renders the feature highlight cards from WELCOME_FEATURES */}
        <div className="welcome-features">
          {WELCOME_FEATURES.map(feature => (
            <div key={feature.id} className="view-card welcome-feature-card">
              <h3>{feature.title}</h3>
              <p className="muted-text">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Right authentication card with mode tabs and the login/registration form */}
      <section className="view-card welcome-auth-card">
        {/* Tabs to toggle between logging into an existing account and registering a new one */}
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

        {/* Form submitting username and password credentials to the Express auth API */}
        <form onSubmit={handleSubmit} className="welcome-form">
          {/* Username input field */}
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

          {/* Password input field */}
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

          {/* Error banner shown when validation fails or the server returns an error */}
          {errorMessage && (
            <p role="alert" className="error-banner">
              {errorMessage}
            </p>
          )}

          {/* Primary submit button for logging in or creating an account */}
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