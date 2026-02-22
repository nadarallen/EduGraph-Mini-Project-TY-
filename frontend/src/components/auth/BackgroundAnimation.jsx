import React, { useEffect, useState } from 'react';
import './Auth.css';

const BackgroundAnimation = () => {
    const [particles, setParticles] = useState([]);

    useEffect(() => {
        const p = Array.from({ length: 40 }).map((_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            size: `${Math.random() * 3 + 1}px`,
            delay: `${Math.random() * 5}s`,
            duration: `${Math.random() * 10 + 10}s`,
        }));
        setParticles(p);
    }, []);

    return (
        <div className="auth-bg">
            <div className="auth-blob" style={{ top: '10%', left: '10%' }}></div>
            <div className="auth-blob auth-blob-purple" style={{ bottom: '10%', right: '10%' }}></div>

            <div className="particles-container">
                {particles.map(p => (
                    <div
                        key={p.id}
                        className="particle"
                        style={{
                            left: p.left,
                            top: p.top,
                            width: p.size,
                            height: p.size,
                            animationDelay: p.delay,
                            animationDuration: p.duration
                        }}
                    />
                ))}
            </div>

            {/* Subtle Grid / Graph dots */}
            <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
                style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
            </div>
        </div>
    );
};

export default BackgroundAnimation;
