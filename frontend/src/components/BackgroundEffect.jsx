// Animated background with floating gradient orbs
const BackgroundEffect = () => (
    <div
        aria-hidden="true"
        style={{
            position: 'fixed',
            inset: 0,
            zIndex: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
        }}
    >
        {/* Orb 1 — gold, top-left */}
        <div style={{
            position: 'absolute',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            top: '-200px',
            left: '-150px',
            background: 'radial-gradient(circle, rgba(184,134,11,0.13) 0%, transparent 70%)',
            animation: 'orbFloat1 18s ease-in-out infinite',
            willChange: 'transform',
        }} />

        {/* Orb 2 — navy-blue, bottom-right */}
        <div style={{
            position: 'absolute',
            width: '700px',
            height: '700px',
            borderRadius: '50%',
            bottom: '-250px',
            right: '-200px',
            background: 'radial-gradient(circle, rgba(38,68,114,0.3) 0%, transparent 70%)',
            animation: 'orbFloat2 22s ease-in-out infinite',
            willChange: 'transform',
        }} />

        {/* Orb 3 — soft gold, center-right */}
        <div style={{
            position: 'absolute',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            top: '40%',
            right: '10%',
            background: 'radial-gradient(circle, rgba(230,195,113,0.06) 0%, transparent 70%)',
            animation: 'orbFloat3 26s ease-in-out infinite',
            willChange: 'transform',
        }} />

        {/* Orb 4 — deep teal accent, mid-left */}
        <div style={{
            position: 'absolute',
            width: '350px',
            height: '350px',
            borderRadius: '50%',
            top: '55%',
            left: '5%',
            background: 'radial-gradient(circle, rgba(26,58,110,0.2) 0%, transparent 70%)',
            animation: 'orbFloat4 20s ease-in-out infinite',
            willChange: 'transform',
        }} />

        {/* Subtle mesh grid overlay */}
        <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `
        linear-gradient(rgba(30,51,88,0.07) 1px, transparent 1px),
        linear-gradient(90deg, rgba(30,51,88,0.07) 1px, transparent 1px)
      `,
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,0.4) 0%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,0.4) 0%, transparent 75%)',
        }} />
    </div>
);

export default BackgroundEffect;
