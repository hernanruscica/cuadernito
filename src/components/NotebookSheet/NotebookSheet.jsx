import { forwardRef } from "react";
import styles from "./NotebookSheet.module.css";

const NotebookSheet = forwardRef(function NotebookSheet({ children }, ref) {
  return (
    <div ref={ref} className={styles.mainScreenContainer}>
      <div className={styles.listSection}>{children}</div>
    </div>
  );
});

export default NotebookSheet;
