import React, { useState } from 'react';
import Modal from '@/components/Modal';

interface RealisasiModalProps {
  open: boolean;
  onClose: () => void;
  currentAmount: number;
  onSave: (amount: number) => void;
}

const RealisasiModal: React.FC<RealisasiModalProps> = ({ open, onClose, currentAmount, onSave }) => {
  const [amount, setAmount] = useState(String(currentAmount));

  return (
    <Modal open={open} onClose={onClose} title="Update Realisasi">
      <div className="space-y-4">
        <div>
          <label className="sanfiq-label">Jumlah Realisasi (Rp)</label>
          <input
            className="sanfiq-input"
            type="number"
            placeholder="Masukkan jumlah realisasi"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />
        </div>
        <button className="sanfiq-btn-primary" onClick={() => { onSave(Number(amount)); onClose(); }}>
          Simpan
        </button>
      </div>
    </Modal>
  );
};

export default RealisasiModal;
