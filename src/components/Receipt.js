// src/components/Receipt.js
// The printable payment receipt. Used by both the admin and resident receipt pages.

import { Building2 } from "lucide-react";
import { formatMoney, formatDateTime, formatDate, monthName, label } from "@/lib/format";
import styles from "./Receipt.module.css";

export default function Receipt({ payment }) {
  const { bill } = payment;
  const flat = bill.flat;
  const resident = flat.tenant ?? flat.owner;

  return (
    <div className={styles.receipt}>
      <div className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.icon}><Building2 size={22} /></span>
          <div>
            <strong>Apartment Management System</strong>
            <div className={styles.muted}>Payment receipt</div>
          </div>
        </div>
        <div className={styles.receiptNo}>
          <div className={styles.muted}>Receipt no.</div>
          <strong>{payment.receiptNo}</strong>
        </div>
      </div>

      <div className={styles.simulated}>
        SIMULATED PAYMENT: this is an academic project. No real money was transferred.
      </div>

      <div className={styles.columns}>
        <div>
          <div className={styles.label}>Billed to</div>
          <div className={styles.value}>{resident?.fullName ?? "Flat " + flat.flatNumber}</div>
          <div className={styles.muted}>Flat {flat.flatNumber}, Floor {flat.floor}</div>
          {resident && <div className={styles.muted}>{resident.phone}</div>}
        </div>
        <div className={styles.rightCol}>
          <div className={styles.label}>Payment date</div>
          <div className={styles.value}>{formatDateTime(payment.paidAt)}</div>
          <div className={styles.muted}>Method: {label(payment.method)}</div>
        </div>
      </div>

      <table className={styles.table}>
        <thead>
          <tr><th>Description</th><th>Period</th><th>Due date</th><th className={styles.amount}>Amount</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>{bill.title} ({label(bill.type)})</td>
            <td>{monthName(bill.month)} {bill.year}</td>
            <td>{formatDate(bill.dueDate)}</td>
            <td className={styles.amount}>{formatMoney(payment.amount)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Total paid</td>
            <td className={styles.amount}>{formatMoney(payment.amount)}</td>
          </tr>
        </tfoot>
      </table>

      <div className={styles.footer}>
        <span className={styles.paid}>PAID</span>
        <span className={styles.muted}>Recorded by: {payment.recordedBy?.fullName ?? "System"}</span>
      </div>
    </div>
  );
}
