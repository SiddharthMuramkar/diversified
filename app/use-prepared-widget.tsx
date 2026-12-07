"use client";

import { useRef, useState } from "react";
import { acceptPreparedOffer, annotationVisible, applyPreparedRequest, editPreparedView, initialPreparedView, parsePreparedRequest, type PreparedView } from "@/lib/pilot/prepared-request";
import type { StatementWidgetInputs } from "@/lib/pilot/statement-widget";
import type { SaleTimingWidgetInputs } from "@/lib/pilot/sale-timing-widget";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import styles from "./pilot-workbench.module.css";

export function usePreparedWidget<T extends StatementWidgetInputs | SaleTimingWidgetInputs>(lessonId: string) {
  const [view, setView] = useState(() => initialPreparedView(lessonId) as PreparedView<T>);
  const ref = useRef(view);
  const sourceTurn = useRef<string | null>(null);
  function record(outcome: string) {
    if (sourceTurn.current) console.info("tutor_widget", {turnId:sourceTurn.current,outcome});
  }
  function commit(next: PreparedView) {
    ref.current = next as PreparedView<T>;
    setView(ref.current);
  }
  function edit(inputs: T) { commit(editPreparedView(ref.current, inputs)); record("interaction"); }
  function close(closed: boolean) { commit({...ref.current,closed,annotation:null}); record(closed ? "closed" : "reopened"); }
  function receive(payload: Extract<TutorTurnResult,{status:"completed"}>, request: TutorRequest) {
    if(payload.widgetRequest === undefined) return;
    const valid = parsePreparedRequest(lessonId,payload.widgetRequest);
    const next = valid?.kind === "annotation" && (!request.widgetInputs || !annotationVisible(request.widgetInputs, valid))
      ? {...ref.current,status:"ignored" as const}
      : applyPreparedRequest(ref.current,valid);
    sourceTurn.current = payload.evidence.turnId;
    commit(next);
    // Only reviewed IDs and lifecycle outcomes, never questions or raw payloads.
    console.info("tutor_widget", {turnId:payload.evidence.turnId,request:valid,outcome:next.status});
  }
  const feedback = (
    <div className={styles.widgetActions}>
      {view.status === "invalid" && <p role="status">Widget suggestion could not be loaded. Your existing work is unchanged. Ask again to retry.</p>}
      {view.offer && <>
        <p role="status">The Tutor suggests {view.offer.preset.replaceAll("-"," ")}. Keep your current work or open the suggestion.</p>
        <button type="button" className={styles.toggleButton} onClick={()=>{commit(acceptPreparedOffer(ref.current));record("accepted");}}>Accept suggested Widget</button>
        <button type="button" className={styles.toggleButton} onClick={()=>{commit({...ref.current,offer:null,status:"idle"});record("declined");}}>Decline suggestion</button>
      </>}
    </div>
  );
  return {view,edit,close,receive,feedback};
}
