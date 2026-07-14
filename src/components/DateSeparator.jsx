export default function DateSeparator({ dateText }) {
  return (
    <div className="date-separator" role="separator" aria-label={dateText}>
      <span className="date-separator-label">{dateText}</span>
    </div>
  );
}
