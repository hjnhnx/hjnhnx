/** Small signature lines: "Ride or Die · design by hjnhnx", then "Founded by Hùng Bùi". */
export default function DesignCredit({ className = "" }: { className?: string }) {
  return (
    <div className={`space-y-0.5 text-center text-xs text-faint ${className}`}>
      <p>
        Ride or Die · design by <span className="font-semibold text-ember">hjnhnx</span> 🏍️
      </p>
      <p>
        Founded by <span className="font-semibold text-gold">Hùng Bùi</span>
      </p>
    </div>
  );
}
