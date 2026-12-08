import styles from "./pilot-workbench.module.css";

/** A pilot Widget's title with its state: "Live view", or for a Pinned view (a frozen
 * copy kept to compare with the live one) a tag and a line that say so. */
export default function PilotWidgetHeading({ title, pinned }: { title: string; pinned: boolean }) {
  return (
    <>
      <div className={styles.widgetIntro}>
        <h3 className={styles.widgetTitle}>{title}</h3>
        <span className={styles.stateTag} data-state={pinned ? "pinned" : undefined}>
          {pinned ? "Pinned view · Frozen" : "Live view"}
        </span>
      </div>
      {pinned && (
        <p className={styles.metaLine}>A frozen copy to compare with the live view. Changing the live view will not update this Pinned view.</p>
      )}
    </>
  );
}
