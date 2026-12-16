import { useContext, useId } from 'react';
import PropTypes from 'prop-types';
import ModalButton from '../ModalButton/ModalButton';
import { FiXCircle, FiTrash2 } from "react-icons/fi";
import Modal from './Modal';
import { DataContext } from '../../context/DataContext';
import './Modal.css';

export const ModalConfirm = ({
  isOpen,
  onClose,
  title = '',
  itemName = '',
  onClickYes,
  onClickNot,
  yesText,
  notText,
  danger = false,
}) => {
  const context = useContext(DataContext);
  const translations = context?.translations;
  const titleId = useId();
  const cancelLabel = notText || translations?.cancelButton || 'Cancel';
  const confirmLabel = yesText || translations?.rowButtonSave || 'Yes';

  return (
    <Modal isOpen={isOpen} onClose={onClose} labelledBy={titleId}>
      <p id={titleId} className="modal-content-paragraph">
        {title} <br /><strong><em>{itemName}</em></strong>
      </p>
      <div className="buttons-container">
        <ModalButton onClickHandler={onClickNot || onClose} text={cancelLabel}>
          <FiXCircle />
        </ModalButton>

        <ModalButton onClickHandler={onClickYes} text={confirmLabel} danger={danger}>
          <FiTrash2 />
        </ModalButton>
      </div>
    </Modal>
  );
};

ModalConfirm.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  itemName: PropTypes.string,
  onClickYes: PropTypes.func,
  onClickNot: PropTypes.func,
  yesText: PropTypes.string,
  notText: PropTypes.string,
  danger: PropTypes.bool,
};
