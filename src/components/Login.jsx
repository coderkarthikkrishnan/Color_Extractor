import React, { useState } from 'react';
import { auth } from '../firebase';
import { GoogleAuthProvider, signInWithPopup, signInAnonymously } from 'firebase/auth';

export default function Login() {
    const [error, setError] = useState('');

    const handleGoogleLogin = async () => {
        try {
            setError('');
            const provider = new GoogleAuthProvider();
            await signInWithPopup(auth, provider);
        } catch (err) {
            setError('Failed to log in with Google.');
            console.error(err);
        }
    };

    const handleGuestLogin = async () => {
        try {
            setError('');
            await signInAnonymously(auth);
        } catch (err) {
            setError('Failed to log in as guest.');
            console.error(err);
        }
    };

    return (
        <div className="landing-container">
            <div style={{ maxWidth: '400px' }}>
                <h1 className="logo" style={{ fontSize: '3rem', marginBottom: '1rem' }}>ChromaExtract</h1>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    Minimalist palette generator. Extract colors from your images instantly.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <button onClick={handleGoogleLogin} className="btn-primary">
                        Sign in with Google
                    </button>
                    <button onClick={handleGuestLogin} className="btn-secondary">
                        Continue as Guest
                    </button>
                </div>

                {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
            </div>
        </div>
    );
}
