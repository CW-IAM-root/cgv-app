import { useContext, useOptimistic, useActionState } from 'react';
import { AppContext } from '../context/AppContext';
import styles from './CouponPage.module.css';

// React 19의 Actions를 활용한 쿠폰 발급 함수
async function issueCouponAction(prevState, formData) {
  // 실제로는 서버 API 호출이 있을 것입니다
  await new Promise(resolve => setTimeout(resolve, 1000)); // 네트워크 지연 시뮬레이션
  
  // 10% 확률로 실패 (이미 한도 초과 등)
  if (Math.random() < 0.1) {
    return { success: false, error: '쿠폰 발급에 실패했습니다. 다시 시도해주세요.' };
  }
  
  return { 
    success: true, 
    coupon: { 
      discount: 2000,
      code: 'CGV' + Date.now().toString().slice(-6)
    }
  };
}

export default function CouponPage() {
  const { state, dispatch } = useContext(AppContext);
  const [actionState, submitAction, isPending] = useActionState(issueCouponAction, null);
  
  // React 19의 useOptimistic을 사용하여 낙관적 업데이트 구현
  const [optimisticCoupon, addOptimisticCoupon] = useOptimistic(
    state.coupon,
    (currentCoupon, newCoupon) => ({
      ...currentCoupon,
      ...newCoupon
    })
  );
  
  const handleIssueCoupon = async (formData) => {
    // 낙관적 업데이트: 먼저 UI 업데이트
    addOptimisticCoupon({
      totalIssued: optimisticCoupon.totalIssued + 1,
      userCoupon: { 
        isLoading: true, // 로딩 상태 표시
        discount: 2000 
      }
    });
    
    // 실제 Action 실행
    const result = await submitAction(formData);
    
    if (result?.success) {
      // 성공시 실제 상태 업데이트
      dispatch({
        type: 'ISSUE_COUPON',
        payload: result.coupon
      });
    }
  };
  
  const remainingCoupons = optimisticCoupon.maxCoupons - optimisticCoupon.totalIssued;
  const progressPercentage = (optimisticCoupon.totalIssued / optimisticCoupon.maxCoupons) * 100;
  
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>🎬 CGV 할인쿠폰</h1>
        <p>선착순 450만장 한정! 영화 관람 시 2,000원 할인</p>
      </div>
      
      <div className={styles.progress}>
        <div className={styles.progressInfo}>
          <span>발급된 쿠폰: {optimisticCoupon.totalIssued.toLocaleString()}장</span>
          <span>남은 쿠폰: {remainingCoupons.toLocaleString()}장</span>
        </div>
        <div className={styles.progressBar}>
          <div 
            className={styles.progressFill}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <div className={styles.progressPercentage}>
          {progressPercentage.toFixed(2)}% 발급 완료
        </div>
      </div>
      
      {optimisticCoupon.userCoupon ? (
        <div className={styles.couponResult}>
          {optimisticCoupon.userCoupon.isLoading ? (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <p>쿠폰 발급 중...</p>
            </div>
          ) : (
            <div className={styles.success}>
              <h2>🎉 쿠폰 발급 완료!</h2>
              <div className={styles.coupon}>
                <div className={styles.couponHeader}>CGV 할인쿠폰</div>
                <div className={styles.couponAmount}>2,000원 할인</div>
                <div className={styles.couponCode}>
                  쿠폰번호: {optimisticCoupon.userCoupon.id}
                </div>
              </div>
              <p>영화 예매 시 자동으로 적용됩니다!</p>
            </div>
          )}
        </div>
      ) : (
        <form action={handleIssueCoupon} className={styles.couponForm}>
          <button 
            type="submit" 
            disabled={isPending || remainingCoupons <= 0}
            className={styles.issueButton}
          >
            {isPending ? '발급 중...' : remainingCoupons <= 0 ? '쿠폰 소진' : '쿠폰 받기'}
          </button>
          
          {actionState?.error && (
            <div className={styles.error}>
              {actionState.error}
            </div>
          )}
        </form>
      )}
      
      <div className={styles.info}>
        <h3>쿠폰 사용 안내</h3>
        <ul>
          <li>1인 1매 발급 제한</li>
          <li>모든 영화 관람 시 사용 가능</li>
          <li>다른 할인과 중복 적용 불가</li>
          <li>발급일로부터 30일 유효</li>
        </ul>
      </div>
    </div>
  );
}