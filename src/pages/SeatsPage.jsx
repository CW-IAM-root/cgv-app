import { useContext, useState, useOptimistic, useActionState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { SEAT_LAYOUT } from '../data/movies';
import styles from './SeatsPage.module.css';

// 좌석 선택 Action (실제로는 서버와 통신)
async function selectSeatAction(prevState, formData) {
  const seatId = formData.get('seatId');
  
  // 네트워크 지연 시뮬레이션
  await new Promise(resolve => setTimeout(resolve, 300));
  
  // 5% 확률로 이미 다른 사람이 선택한 좌석이라고 가정
  if (Math.random() < 0.05) {
    return { 
      success: false, 
      error: '이미 선택된 좌석입니다. 다른 좌석을 선택해주세요.',
      seatId 
    };
  }
  
  return { success: true, seatId };
}

export default function SeatsPage() {
  const { state, dispatch } = useContext(AppContext);
  const navigate = useNavigate();
  const [actionState, submitAction, isPending] = useActionState(selectSeatAction, null);
  
  const { selectedMovie, selectedTheater, selectedTime, selectedSeats, totalPrice } = state.booking;
  
  // 이미 예약된 좌석들 (시뮬레이션)
  const [reservedSeats] = useState(() => {
    const reserved = new Set();
    // 랜덤하게 몇 개 좌석을 이미 예약된 것으로 설정
    for (let i = 0; i < 15; i++) {
      const row = SEAT_LAYOUT.rows[Math.floor(Math.random() * SEAT_LAYOUT.rows.length)];
      const seat = Math.floor(Math.random() * SEAT_LAYOUT.seatsPerRow) + 1;
      reserved.add(`${row}${seat}`);
    }
    return reserved;
  });
  
  // useOptimistic으로 좌석 선택의 낙관적 업데이트
  const [optimisticSeats, addOptimisticSeat] = useOptimistic(
    selectedSeats,
    (currentSeats, { seatId, action }) => {
      if (action === 'add') {
        return currentSeats.includes(seatId) ? currentSeats : [...currentSeats, seatId];
      }
      return currentSeats.filter(id => id !== seatId);
    }
  );
  
  const handleSeatClick = async (seatId) => {
    if (reservedSeats.has(seatId)) return;
    
    const isSelected = optimisticSeats.includes(seatId);
    const action = isSelected ? 'remove' : 'add';
    
    // 낙관적 업데이트: UI 즉시 반영
    addOptimisticSeat({ seatId, action });
    
    // 실제 Action 실행
    const formData = new FormData();
    formData.append('seatId', seatId);
    formData.append('action', action);
    
    const result = await submitAction(formData);
    
    if (result?.success) {
      // 서버 응답 성공 시 실제 상태 업데이트
      dispatch({ type: 'TOGGLE_SEAT', payload: seatId });
    } else if (result?.error) {
      // 실패 시 낙관적 업데이트 되돌리기는 React가 자동으로 처리
      alert(result.error);
    }
  };
  
  const handleProceedToPayment = () => {
    if (optimisticSeats.length === 0) {
      alert('좌석을 선택해주세요.');
      return;
    }
    navigate('/payment');
  };
  
  if (!selectedMovie) {
    navigate('/movies');
    return null;
  }
  
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>좌석 선택</h1>
        <div className={styles.movieInfo}>
          <span>{selectedMovie.title}</span>
          <span>{selectedTheater.name}</span>
          <span>{selectedTime}</span>
        </div>
      </div>
      
      <div className={styles.screenArea}>
        <div className={styles.screen}>SCREEN</div>
      </div>
      
      <div className={styles.seatsContainer}>
        <SeatMap 
          layout={SEAT_LAYOUT}
          selectedSeats={optimisticSeats}
          reservedSeats={reservedSeats}
          onSeatClick={handleSeatClick}
          isPending={isPending}
        />
      </div>
      
      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <div className={`${styles.seat} ${styles.available}`} />
          <span>선택 가능</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.seat} ${styles.selected}`} />
          <span>선택됨</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.seat} ${styles.reserved}`} />
          <span>예약됨</span>
        </div>
      </div>
      
      <div className={styles.summary}>
        <div className={styles.selectedInfo}>
          <h3>선택된 좌석: {optimisticSeats.length}석</h3>
          <div className={styles.seatList}>
            {optimisticSeats.map(seatId => (
              <span key={seatId} className={styles.selectedSeat}>{seatId}</span>
            ))}
          </div>
        </div>
        <div className={styles.priceInfo}>
          <span className={styles.totalPrice}>
            총 금액: {(optimisticSeats.length * 12000).toLocaleString()}원
          </span>
          <button 
            className={styles.paymentButton}
            onClick={handleProceedToPayment}
            disabled={optimisticSeats.length === 0}
          >
            결제하기
          </button>
        </div>
      </div>
    </div>
  );
}

function SeatMap({ layout, selectedSeats, reservedSeats, onSeatClick, isPending }) {
  return (
    <div className={styles.seatMap}>
      {layout.rows.map(row => (
        <div key={row} className={styles.seatRow}>
          <span className={styles.rowLabel}>{row}</span>
          {Array.from({ length: layout.seatsPerRow }, (_, index) => {
            const seatNumber = index + 1;
            const seatId = `${row}${seatNumber}`;
            const isAisle = layout.aisles.includes(seatNumber);
            const isSelected = selectedSeats.includes(seatId);
            const isReserved = reservedSeats.has(seatId);
            
            return (
              <div key={seatNumber} className={styles.seatWrapper}>
                <button
                  className={`${styles.seat} ${
                    isReserved ? styles.reserved : 
                    isSelected ? styles.selected : 
                    styles.available
                  }`}
                  onClick={() => onSeatClick(seatId)}
                  disabled={isReserved || isPending}
                >
                  {seatNumber}
                </button>
                {isAisle && <div className={styles.aisle} />}
              </div>
            );
          })}
          <span className={styles.rowLabel}>{row}</span>
        </div>
      ))}
    </div>
  );
}