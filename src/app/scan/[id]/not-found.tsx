import Link from "next/link";
import StatusPage from "@/components/StatusPage";

export default function ScanNotFound() {
  return (
    <StatusPage readout="404" label="No scan at this address">
      <h1 className="status-title balance">This scan does not exist</h1>
      <p className="status-text">
        The link may be mistyped or cut short. A real scan&apos;s page never expires.
      </p>
      <Link href="/" className="btn-primary status-cta">Scan a product</Link>
    </StatusPage>
  );
}
