import { Link } from 'react-router-dom';

export default function CompliancePage() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-10 sm:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Compliance</p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">Traditional KYC vs PrivaKYC</h1>
        </div>
        <Link
          to="/dashboard"
          className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to dashboard
        </Link>
      </div>

      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-card">
        <table className="min-w-full border-separate border-spacing-0 text-left text-sm text-slate-700">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Traditional KYC</th>
              <th className="px-6 py-4">PrivaKYC</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-200 bg-white">
              <td className="px-6 py-5 font-medium text-slate-900">Data retention</td>
              <td className="px-6 py-5">Raw Aadhaar stored in bank systems</td>
              <td className="px-6 py-5">Only cryptographic proofs saved, no raw data</td>
            </tr>
            <tr className="border-t border-slate-200 bg-slate-50">
              <td className="px-6 py-5 font-medium text-slate-900">Privacy</td>
              <td className="px-6 py-5">Full identity exposure</td>
              <td className="px-6 py-5">Selective disclosure by design</td>
            </tr>
            <tr className="border-t border-slate-200 bg-white">
              <td className="px-6 py-5 font-medium text-slate-900">Compliance</td>
              <td className="px-6 py-5">Conflicting RBI/PMLA retention rules</td>
              <td className="px-6 py-5">DPDP-aligned minimal storage</td>
            </tr>
            <tr className="border-t border-slate-200 bg-slate-50">
              <td className="px-6 py-5 font-medium text-slate-900">Fraud risk</td>
              <td className="px-6 py-5">Mule accounts and credential reuse</td>
              <td className="px-6 py-5">Device-bound proofs with fast revocation</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
