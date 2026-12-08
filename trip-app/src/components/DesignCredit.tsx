/** Small signature line: "Ride or Die · design by hjnhnx". */
export default function DesignCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-center text-xs text-faint ${className}`}>
      Ride or Die · design by <span className="font-semibold text-ember">hjnhnx</span> 🏍️
    </p>
  );
}
