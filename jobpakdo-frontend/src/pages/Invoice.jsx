import React from "react";
import { useParams } from "react-router-dom";
import { Printer, Briefcase } from "lucide-react";
import Button from "../components/ui/Button";
import { PageLoader, ErrorState } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";
import { inr } from "../lib/format";

/** Printable tax invoice for a plan purchase. */
export default function Invoice() {
  const { id } = useParams();
  const { data: inv, loading, error, reload } = useApi(`/subscription/invoices/${id}`);
  useSeo({ title: inv ? `Invoice ${inv.invoice_no}` : "Invoice", noindex: true });

  if (loading && !inv) return <PageLoader />;
  if (error) return <div className="container-app py-16"><ErrorState error={error} onRetry={reload} /></div>;
  if (!inv) return null;

  return (
    <div className="min-h-screen bg-bg py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-3xl px-4">
        <div className="mb-4 flex justify-end print:hidden">
          <Button icon={Printer} size="sm" onClick={() => window.print()}>Print / Save as PDF</Button>
        </div>
        <article className="rounded-card border border-borderc bg-white p-8 shadow-softer print:border-0 print:shadow-none">
          <header className="flex flex-col gap-6 border-b border-borderc pb-6 sm:flex-row sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white"><Briefcase size={16} /></span>
                <span className="text-lg font-extrabold text-textp">JobPakdo<span className="text-primary">.in</span></span>
              </div>
              <p className="mt-3 text-sm font-semibold text-textp">{inv.seller.name}</p>
              {inv.seller.address && <p className="max-w-xs whitespace-pre-line text-sm text-texts">{inv.seller.address}</p>}
              {inv.seller.gstin && <p className="text-sm text-texts">GSTIN: {inv.seller.gstin}</p>}
              {inv.seller.email && <p className="text-sm text-texts">{inv.seller.email}</p>}
            </div>
            <div className="sm:text-right">
              <h1 className="text-xl font-bold text-textp">{inv.seller.gstin ? "Tax Invoice" : "Invoice"}</h1>
              <p className="mt-2 text-sm text-texts">No. <span className="font-semibold text-textp">{inv.invoice_no}</span></p>
              <p className="text-sm text-texts">Date: {inv.date}</p>
              <p className={`mt-2 inline-block rounded-pill px-2.5 py-0.5 text-xs font-semibold ${inv.paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                {inv.paid ? "Paid" : inv.status}
              </p>
            </div>
          </header>

          <section className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-texts">Billed to</p>
            <p className="mt-1 text-sm font-semibold text-textp">{inv.buyer.name}</p>
            <p className="text-sm text-texts">{inv.buyer.email}{inv.buyer.phone ? ` · ${inv.buyer.phone}` : ""}</p>
          </section>

          <table className="mt-8 w-full text-sm">
            <thead>
              <tr className="border-b border-borderc text-left text-xs text-texts">
                <th className="py-2 font-medium">Description</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr className="border-b border-borderc">
                <td className="py-3 text-textp">{inv.line}</td>
                <td className="py-3 text-right text-textp">{inr(inv.taxable)}</td>
              </tr>
              {inv.gst_percent > 0 && (
                <tr>
                  <td className="pt-3 text-texts">GST @ {inv.gst_percent}%</td>
                  <td className="pt-3 text-right text-texts">{inr(inv.tax)}</td>
                </tr>
              )}
              <tr>
                <td className="pt-3 font-semibold text-textp">Total</td>
                <td className="pt-3 text-right text-lg font-bold text-textp">{inr(inv.total)}</td>
              </tr>
            </tbody>
          </table>

          {inv.payment_ref && <p className="mt-8 text-xs text-texts">Payment reference: {inv.payment_ref}</p>}
          <p className="mt-2 text-xs text-texts">This is a computer-generated invoice and does not require a signature.</p>
        </article>
      </div>
    </div>
  );
}
