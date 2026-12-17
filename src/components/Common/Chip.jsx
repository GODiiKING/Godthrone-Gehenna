// Small outlined stat label, as in the prototype's combat panels ("Health: 10").
export default function Chip({ children, className = '' }) { return <div className={`chip ${className}`}>{children}</div>; }
