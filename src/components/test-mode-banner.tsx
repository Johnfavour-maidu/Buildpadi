export function TestModeBanner() {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <strong>Test mode:</strong> payments are simulated and no real money is charged. Live payments
      will be switched on before launch.
    </div>
  );
}
