export default function Card({ children, className = '', onClick, hover = false }) {
  return (
    <div
      onClick={onClick}
      className={`card ${hover ? 'transition-all duration-200 hover:shadow-md hover:border-gray-300 cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={`card-body ${className}`}>{children}</div>;
}
