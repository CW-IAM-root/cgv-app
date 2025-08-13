import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { MOVIES, THEATERS } from '../data/movies';
import styles from './MoviesPage.module.css';

export default function MoviesPage() {
  const { dispatch } = useContext(AppContext);
  const navigate = useNavigate();
  const [selectedTheater, setSelectedTheater] = useState(THEATERS[0]);
  
  const handleMovieSelect = (movie, theater, time) => {
    // React 19의 간소화된 상태 업데이트 (React Compiler가 최적화)
    dispatch({ type: 'SELECT_MOVIE', payload: movie });
    dispatch({ 
      type: 'SELECT_THEATER_TIME', 
      payload: { theater, time } 
    });
    navigate('/seats');
  };
  
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>🎬 현재 상영작</h1>
        <div className={styles.theaterSelector}>
          <label>극장 선택:</label>
          <select 
            value={selectedTheater.id} 
            onChange={(e) => setSelectedTheater(THEATERS.find(t => t.id === Number(e.target.value)))}
            className={styles.select}
          >
            {THEATERS.map(theater => (
              <option key={theater.id} value={theater.id}>
                {theater.name} ({theater.location})
              </option>
            ))}
          </select>
        </div>
      </header>
      
      <div className={styles.movieGrid}>
        {MOVIES.map(movie => (
          <MovieCard 
            key={movie.id} 
            movie={movie} 
            theater={selectedTheater}
            onMovieSelect={handleMovieSelect}
          />
        ))}
      </div>
    </div>
  );
}

function MovieCard({ movie, theater, onMovieSelect }) {
  const [selectedTime, setSelectedTime] = useState(null);
  
  return (
    <div className={styles.movieCard}>
      <div className={styles.moviePoster}>
        <img src={movie.poster} alt={movie.title} />
        <div className={styles.movieRating}>{movie.rating}</div>
      </div>
      
      <div className={styles.movieInfo}>
        <h3>{movie.title}</h3>
        <p className={styles.genre}>{movie.genre} • {movie.duration}분</p>
        <p className={styles.description}>{movie.description}</p>
        
        <div className={styles.showTimes}>
          <h4>상영시간</h4>
          <div className={styles.timeSlots}>
            {movie.showTimes.map(time => (
              <button
                key={time}
                className={`${styles.timeSlot} ${selectedTime === time ? styles.selected : ''}`}
                onClick={() => setSelectedTime(time)}
              >
                {time}
              </button>
            ))}
          </div>
          
          {selectedTime && (
            <button
              className={styles.selectButton}
              onClick={() => onMovieSelect(movie, theater, selectedTime)}
            >
              좌석 선택하기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}