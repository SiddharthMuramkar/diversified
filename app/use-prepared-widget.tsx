"use client";

import { useRef, useState } from "react";
import { acceptPreparedOffer, annotationVisible, applyPreparedRequest, editPreparedView, initialPreparedView, parsePreparedRequest, selectionKey, type PreparedRequest, type PreparedView } from "@/lib/pilot/prepared-request";
import type { StatementWidgetInputs } from "@/lib/pilot/statement-widget";
import { buildComposedSaleTimingSpec, type SaleTimingWidgetInputs } from "@/lib/pilot/sale-timing-widget";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import { capturePinSnapshot, pinSnapshotsEqual } from "@/lib/pilot/workbench";
import { selectionsEqual, type PreparedSelection } from "@/lib/pilot/prepared-request";
import styles from "./pilot-workbench.module.css";

export function usePreparedWidget<T extends StatementWidgetInputs | SaleTimingWidgetInputs>(lessonId: string) {
  const [view, setView] = useState(() => initialPreparedView(lessonId) as PreparedView<T>);
  const ref = useRef(view);
  const [pin, setPin] = useState<Readonly<{inputs: T; selection: PreparedSelection}> | null>(null);
  const [retryQuestion,setRetryQuestion]=useState<string | null>(null);
  const sourceTurn = useRef<string | null>(null);
  const offeredTurn = useRef<string | null>(null);
  const pendingRender = useRef<{ prior: PreparedView; turnId: string; request: PreparedRequest } | null>(null);
  const [renderRevision, setRenderRevision] = useState(0);
  const hasRendered = useRef(false);
  const [failure, setFailure] = useState<'first' | 'update' | null>(null);
  function record(outcome: string) {
    if (sourceTurn.current) console.info("tutor_widget", {turnId:sourceTurn.current,outcome});
  }
  function commit(next: PreparedView) {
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
    const turnId = payload.evidence.turnId;
    if (next.status === "offered") offeredTurn.current = turnId;
    if (next.status === "displayed" && valid) {
      stageRender(next, turnId, valid);
    } else {
      if (next.status === "invalid") setFailure(hasRendered.current ? "update" : "first");
      commit(next);
      console.info("tutor_widget", {turnId,request:valid,outcome:next.status});
    }
  }
  function stageRender(next: PreparedView, turnId: string, request: PreparedRequest) {
    pendingRender.current = {prior: ref.current, turnId, request};
    if (!hasRendered.current) setRenderRevision(revision => revision + 1);
    setFailure(null);
    commit(next);
  }
  function rendered() {
    hasRendered.current = true;
    if (!pendingRender.current && !retryQuestion && ref.current.status === "invalid") commit({...ref.current,status:"idle"});
    const pending = pendingRender.current;
    if (!pending) return;
    pendingRender.current = null;
    if (pending.request.kind !== "annotation") sourceTurn.current = pending.turnId;
    console.info("tutor_widget", {turnId:pending.turnId,request:pending.request,outcome:"displayed"});
  }
  function renderFailed() {
    const pending = pendingRender.current;
    pendingRender.current = null;
    setFailure(hasRendered.current ? "update" : "first");
    if (pending) {
      console.info("tutor_widget", {turnId:pending.turnId,request:pending.request,outcome:"render_failed"});
      commit({...pending.prior,offer:null,status:"invalid"});
      setRenderRevision(revision => revision + 1);
    } else {
      commit({...ref.current,status:"invalid"});
    }
  }
  function feedback(retry: (question:string)=>boolean, sending: boolean) { return (
    <div className={styles.widgetActions}>
      {sending && <p role="status">{view.closed ? "Tutor is answering. Your Widget remains closed." : "Tutor is answering. Keep exploring your confirmed Widget."}</p>}
      {view.status === "invalid" && <p role="status">{failure === "first" ? "The first Widget could not be loaded." : "Widget suggestion could not be loaded. Your existing work is unchanged."}</p>}
      {view.status === "invalid" && retryQuestion && <button type="button" className={styles.toggleButton} disabled={sending} onClick={()=>retry(retryQuestion)}>Retry Widget suggestion</button>}
      {view.offer && <>
        <p role="status">The Tutor suggests {view.offer.kind === "composed" ? "a composed view of " : ""}{view.offer.preset.replaceAll("-"," ")}. Keep your current work or open the suggestion.</p>
        <button type="button" className={styles.toggleButton} onClick={()=>{const turnId=offeredTurn.current;const offer=ref.current.offer;if(turnId && offer){console.info("tutor_widget",{turnId,outcome:"accepted"});stageRender(acceptPreparedOffer(ref.current),turnId,offer);}offeredTurn.current=null;}}>Accept suggested Widget</button>
        <button type="button" className={styles.toggleButton} onClick={()=>{commit({...ref.current,offer:null,status:"idle"});if(offeredTurn.current) console.info("tutor_widget",{turnId:offeredTurn.current,outcome:"declined"});offeredTurn.current=null;}}>Decline suggestion</button>
      </>}
    </div>
  ); }
  function pinCurrent() {
    setPin(capturePinSnapshot({inputs: ref.current.inputs, selection: ref.current.selection}));
  }
  const pinIsCurrent = !!pin && pinSnapshotsEqual(pin.inputs,view.inputs) && selectionsEqual(pin.selection,view.selection);
  return {view,edit,close,receive,feedback,renderFailed,rendered,pin,pinCurrent,pinIsCurrent,removePin:()=>setPin(null),renderKey:selectionKey(view.selection)+":"+renderRevision};
}
