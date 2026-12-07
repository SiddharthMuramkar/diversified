"use client";

import { useRef, useState } from "react";
import { acceptPreparedOffer, annotationVisible, applyPreparedRequest, editPreparedView, initialPreparedView, parsePreparedRequest, type PreparedView } from "@/lib/pilot/prepared-request";
import type { StatementWidgetInputs } from "@/lib/pilot/statement-widget";
import { buildComposedSaleTimingSpec, type SaleTimingWidgetInputs } from "@/lib/pilot/sale-timing-widget";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import styles from "./pilot-workbench.module.css";

export function usePreparedWidget<T extends StatementWidgetInputs | SaleTimingWidgetInputs>(lessonId: string) {
  const [view, setView] = useState(() => initialPreparedView(lessonId) as PreparedView<T>);
  const ref = useRef(view);
  const [retryQuestion,setRetryQuestion]=useState<string | null>(null);
  const sourceTurn = useRef<string | null>(null);
  const offeredTurn = useRef<string | null>(null);
  const previousView = useRef<PreparedView | null>(null);
  function record(outcome: string) {
    if (sourceTurn.current) console.info("tutor_widget", {turnId:sourceTurn.current,outcome});
  }
  function commit(next: PreparedView) {
    if (next.selection !== ref.current.selection) previousView.current = ref.current;
    ref.current = next as PreparedView<T>;
    setView(ref.current);
  }
  function edit(inputs: T) { commit(editPreparedView(ref.current, inputs)); record("interaction"); }
  function close(closed: boolean) { commit({...ref.current,closed,edited:ref.current.edited || closed,annotation:null}); record(closed ? "closed" : "reopened"); }
  function receive(payload: Extract<TutorTurnResult,{status:"completed"}>, request: TutorRequest) {
    if(payload.widgetRequest === undefined) return;
    let valid = parsePreparedRequest(lessonId,payload.widgetRequest);
    try { if(valid?.kind === "composed") buildComposedSaleTimingSpec(valid); } catch { valid=null; }
    setRetryQuestion(request.question);
    const next = valid?.kind === "annotation" && (!request.widgetInputs || !annotationVisible(request.widgetInputs, valid))
      ? {...ref.current,status:"ignored" as const}
      : applyPreparedRequest(ref.current,valid);
    if (next.status === "offered") offeredTurn.current = payload.evidence.turnId;
    else if (next.status === "displayed" && valid?.kind !== "annotation") sourceTurn.current = payload.evidence.turnId;
    commit(next);
    // Only reviewed IDs and lifecycle outcomes, never questions or raw payloads.
    console.info("tutor_widget", {turnId:payload.evidence.turnId,request:valid,outcome:next.status});
  }
  function rendered() { previousView.current=null; }
  function renderFailed() {
    const prior=previousView.current;
    if(prior) {
      previousView.current=null;
      ref.current={...prior,status:"invalid"} as PreparedView<T>;
      setView(ref.current);
    }
  }
  function feedback(retry: (question:string)=>boolean, sending: boolean) { return (
    <div className={styles.widgetActions}>
      {sending && <p role="status">Tutor is answering. Keep exploring your confirmed Widget.</p>}
      {view.status === "invalid" && <p role="status">Widget suggestion could not be loaded. Your existing work is unchanged.</p>}
      {view.status === "invalid" && retryQuestion && <button type="button" className={styles.toggleButton} disabled={sending} onClick={()=>retry(retryQuestion)}>Retry Widget suggestion</button>}
      {view.offer && <>
        <p role="status">The Tutor suggests {view.offer.kind === "composed" ? "a composed view of " : ""}{view.offer.preset.replaceAll("-"," ")}. Keep your current work or open the suggestion.</p>
        <button type="button" className={styles.toggleButton} onClick={()=>{commit(acceptPreparedOffer(ref.current));sourceTurn.current=offeredTurn.current;offeredTurn.current=null;record("accepted");}}>Accept suggested Widget</button>
        <button type="button" className={styles.toggleButton} onClick={()=>{commit({...ref.current,offer:null,status:"idle"});if(offeredTurn.current) console.info("tutor_widget",{turnId:offeredTurn.current,outcome:"declined"});offeredTurn.current=null;}}>Decline suggestion</button>
      </>}
    </div>
  ); }
  return {view,edit,close,receive,feedback,renderFailed,rendered};
}
