import Link from "next/link";

export function WorkspaceBreadcrumb({ current }: { current?: string }) {
  if (!current || current === "Home") {
    return (
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <strong aria-current="page">Home</strong>
      </nav>
    );
  }
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link href="/dashboard">Home</Link>
      <span aria-hidden="true">/</span>
      <strong aria-current="page">{current}</strong>
    </nav>
  );
}
