import React from 'react';
import styles from './button.module.css';
import { FiCheckSquare } from "react-icons/fi";

function CheckButton({onClick}) {
  return (
    <span className={styles.button} onClick={onClick}>
      <FiCheckSquare  />
    </span>
  );
}

export default CheckButton;