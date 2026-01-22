import React, { useState, useEffect, useRef } from 'react';
import ColorThief from 'colorthief';
import { db, auth } from '../firebase';
import { collection, addDoc, query, orderBy, limit, onSnapshot, serverTimestamp } from 'firebase/firestore';

const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
}).join('');

export default function ImageProcessor({ user, onLogout }) {
    const [imageSrc, setImageSrc] = useState(null);
    const [palette, setPalette] = useState([]);
    const [history, setHistory] = useState([]);
    const [error, setError] = useState('');
    const imgRef = useRef(null);

    // Load cached image
    useEffect(() => {
        const cached = localStorage.getItem('cachedImage');
        if (cached) {
            setImageSrc(cached);
        }
    }, []);

    // Subscribe to history
    useEffect(() => {
        if (!user) return;
        const q = query(
            collection(db, 'users', user.uid, 'palettes'),
            orderBy('createdAt', 'desc'),
            limit(7)
        );
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const hist = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setHistory(hist);
        });
        return () => unsubscribe();
    }, [user]);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setError('File size must be under 5MB.');
            return;
        }
        setError('');

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target.result;
            setImageSrc(base64);
            localStorage.setItem('cachedImage', base64);
        };
        reader.readAsDataURL(file);
    };

    const extractColors = () => {
        if (!imgRef.current) return;
        try {
            const colorThief = new ColorThief();
            // getPalette returns array of [r,g,b] arrays
            const rawPalette = colorThief.getPalette(imgRef.current, 7);
            const hexPalette = rawPalette.map(rgb => rgbToHex(...rgb));
            setPalette(hexPalette);
            savePalette(hexPalette);
        } catch (err) {
            console.error('Error extracting colors:', err);
            setError('Could not extract colors. Ensure image is loaded.');
        }
    };

    const savePalette = async (colors) => {
        if (!user) return;
        try {
            await addDoc(collection(db, 'users', user.uid, 'palettes'), {
                colors,
                createdAt: serverTimestamp()
            });
        } catch (err) {
            console.error('Error saving palette:', err);
        }
    };

    const copyToClipboard = (hex) => {
        navigator.clipboard.writeText(hex);
        alert(`Copied ${hex} to clipboard!`);
    };

    return (
        <div className="app-layout">
            <header className="header">
                <div className="logo">ChromaExtract</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span>{user.isAnonymous ? 'Guest' : user.email}</span>
                    <button onClick={onLogout} className="btn-secondary">Logout</button>
                </div>
            </header>

            <main>
                <div className="upload-area" onClick={() => document.getElementById('fileInput').click()}>
                    <input
                        type="file"
                        id="fileInput"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleImageUpload}
                    />
                    <p style={{ color: 'var(--text-secondary)' }}>Click to upload image (Max 5MB)</p>
                </div>

                {error && <p style={{ color: 'red', textAlign: 'center' }}>{error}</p>}

                {imageSrc && (
                    <div className="preview-container">
                        <img
                            ref={imgRef}
                            src={imageSrc}
                            alt="Preview"
                            className="uploaded-image"
                            crossOrigin="anonymous"
                            onLoad={extractColors}
                        />
                    </div>
                )}

                {palette.length > 0 && (
                    <div>
                        <h3 style={{ marginBottom: '1rem' }}>Extracted Palette</h3>
                        <div className="palette-grid">
                            {palette.map((hex, index) => (
                                <div
                                    key={index}
                                    className="color-swatch"
                                    style={{ backgroundColor: hex }}
                                    onClick={() => copyToClipboard(hex)}
                                    title="Click to copy"
                                >
                                    {hex}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {history.length > 0 && (
                    <section className="history-section">
                        <h3>History</h3>
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            {history.map((item) => (
                                <div key={item.id} className="history-item">
                                    {item.colors.map((c, i) => (
                                        <div
                                            key={i}
                                            className="mini-swatch"
                                            style={{ backgroundColor: c }}
                                            title={c}
                                        />
                                    ))}
                                    <div style={{ marginLeft: 'auto', alignSelf: 'center', fontSize: '0.8rem', color: '#999' }}>
                                        {item.createdAt?.toDate().toLocaleDateString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
