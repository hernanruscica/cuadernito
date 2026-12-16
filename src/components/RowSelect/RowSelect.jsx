import PropTypes from 'prop-types';
import styles from './RowSelect.module.css';

function RowSelect({ text = '', nameSelect = 'default', options = [{ id: 0, name: "default" }], selectedValue, handlerSelect = null }) {
  return (
    <div className={styles.RowSelectContainer}>
      <label htmlFor={nameSelect} className={styles.RowSelectText}>{text}</label>
      <select name={nameSelect} id={nameSelect} value={selectedValue} onChange={handlerSelect} className={styles.select}>
        {options.map((option, index) => (
          <option value={option.id} key={`${index}-${option.name}`} className={styles.option}>
            {option.name}
          </option>
        ))}
      </select>
      <div></div>
    </div>
  );
}

RowSelect.propTypes = {
  text: PropTypes.string,
  nameSelect: PropTypes.string,
  options: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
  })),
  selectedValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  handlerSelect: PropTypes.func,
};

export default RowSelect;
