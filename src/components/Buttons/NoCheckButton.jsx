import React from 'react';
import styles from './button.module.css';
import { FiSquare } from "react-icons/fi";

function NoCheckButton({onClick}) {
  return (
    <span className={styles.button} onClick={onClick}>
      <FiSquare  />
    </span>
  );
}

export default NoCheckButton;