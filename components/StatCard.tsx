export default function StatCard({
  label, value, tone = "jungle"
}: { label: string; value: string; tone?: "jungle" | "ember" | "bark" }) {
  const toneClass = {
    jungle: "bg-jungle-600",
    ember: "bg-ember-500",
    bark: "bg-bark-500"
  }[tone];
  return (
    <div className="card p-4">
      <div className={`h-8 w-8 rounded-lg ${toneClass} mb-3`} />
      <p className="text-xs text-bark-500 dark:text-ember-300">{label}</p>
      <p className="text-xl font-bold text-jungle-800 dark:text-jungle-100 mt-1">{value}</p>
    </div>
  );
}
