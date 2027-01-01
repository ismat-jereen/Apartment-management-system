// src/components/forms/GenerateBillsForm.js
// Admin form to create bills for one month: rent, service charge or a utility bill,
// for all occupied flats or for one flat.

"use client";

import { useState } from "react";
import { useFormAction } from "@/lib/useFormAction";
import { generateBills } from "@/actions/bills";
import SubmitButton from "@/components/ui/SubmitButton";
import FieldError from "@/components/ui/FieldError";
import { MONTHS } from "@/lib/format";

export default function GenerateBillsForm({ flats, defaultMonth, defaultYear }) {
  const [state, handleSubmit, isPending] = useFormAction(generateBills);
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const [type, setType] = useState(v.type ?? "RENT");

  return (
    <form onSubmit={handleSubmit} className="form">
      {state.success && <div className="alert alert-success">{state.success}</div>}
      {state.error && <div className="alert alert-error">{state.error}</div>}

      <div className="grid grid-4" style={{ gap: 16 }}>
        <div className="field">
          <label htmlFor="type">Bill type</label>
          <select id="type" name="type" className="select" defaultValue={v.type ?? "RENT"} onChange={(e) => setType(e.target.value)}>
            <option value="RENT">Monthly rent</option>
            <option value="SERVICE_CHARGE">Service charge</option>
            <option value="UTILITY">Utility bill</option>
          </select>
          <FieldError errors={errors} name="type" />
        </div>

        <div className="field">
          <label htmlFor="month">Month</label>
          <select id="month" name="month" className="select" defaultValue={v.month ?? defaultMonth}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
          <FieldError errors={errors} name="month" />
        </div>

        <div className="field">
          <label htmlFor="year">Year</label>
          <input id="year" name="year" type="number" className="input" defaultValue={v.year ?? defaultYear} />
          <FieldError errors={errors} name="year" />
        </div>

        <div className="field">
          <label htmlFor="dueDay">Due day of month</label>
          <input id="dueDay" name="dueDay" type="number" min="1" max="28" className="input" defaultValue={v.dueDay ?? 10} />
          <FieldError errors={errors} name="dueDay" />
        </div>

        <div className="field">
          <label htmlFor="target">Flats</label>
          <select id="target" name="target" className="select" defaultValue={v.target ?? "ALL"}>
            <option value="ALL">All occupied flats</option>
            {flats.map((f) => (
              <option key={f.id} value={f.id}>Flat {f.flatNumber}</option>
            ))}
          </select>
          <FieldError errors={errors} name="target" />
        </div>

        {type !== "RENT" && (
          <div className="field">
            <label htmlFor="title">{type === "UTILITY" ? "Utility name" : "Description"}</label>
            {type === "UTILITY" ? (
              <select id="title" name="title" className="select" defaultValue={v.title ?? "Electricity"}>
                <option value="Electricity">Electricity</option>
                <option value="Water">Water</option>
                <option value="Gas">Gas</option>
                <option value="Internet">Internet</option>
                <option value="Generator">Generator</option>
              </select>
            ) : (
              <input id="title" name="title" className="input" defaultValue={v.title ?? "Service Charge"} />
            )}
            <FieldError errors={errors} name="title" />
          </div>
        )}

        {type !== "RENT" && (
          <div className="field">
            <label htmlFor="amount">Amount per flat (Tk)</label>
            <input id="amount" name="amount" type="number" min="0" step="0.01" className="input" defaultValue={v.amount} />
            <FieldError errors={errors} name="amount" />
          </div>
        )}
      </div>

      {type === "RENT" && (
        <p className="small muted">Rent uses each flat&apos;s own monthly rent. Bills that already exist for that month are skipped.</p>
      )}

      <div><SubmitButton pending={isPending} pendingText="Creating bills...">Create bills</SubmitButton></div>
    </form>
  );
}
