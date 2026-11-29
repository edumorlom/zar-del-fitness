import styles from "./Marquee.module.css";

export function Marquee({ label, top, bottom }: { label: string; top: string[]; bottom: string[] }) {
  return (
    <section className={styles.band} aria-label={label}>
      <div className={`container ${styles.inner}`}>
        {[top, bottom].map((items, index) => (
          <ul className={styles.row} key={index}>
            {items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        ))}
      </div>
    </section>
  );
}
