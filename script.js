const API_URL = 'http://localhost:3000/movies';

const movieListDiv = document.getElementById('movie-list');
const searchInput = document.getElementById('search-input');
const form = document.getElementById('add-movie-form');

let allMovies = [];
let useApi = true;  // Try API first; fallback to localStorage if fails

// ----- LOCAL STORAGE HELPERS -----

function loadMoviesFromStorage() {
  const data = localStorage.getItem('movies');
  if (data) {
    allMovies = JSON.parse(data);
  } else {
    allMovies = [];
  }
  renderMovies(allMovies);
}

function saveMoviesToStorage() {
  localStorage.setItem('movies', JSON.stringify(allMovies));
}

// ----- RENDER FUNCTION -----

function renderMovies(moviesToDisplay) {
  movieListDiv.innerHTML = '';
  if (moviesToDisplay.length === 0) {
    movieListDiv.innerHTML = '<p>No movies found matching your criteria.</p>';
    return;
  }
  moviesToDisplay.forEach(movie => {
    const movieElement = document.createElement('div');
    movieElement.classList.add('movie-item');
    movieElement.innerHTML = `
      <p><strong>${movie.title}</strong> (${movie.year}) - ${movie.genre}</p>
      <button class="edit-btn">Edit</button>
      <button class="delete-btn">Delete</button>
    `;
    movieListDiv.appendChild(movieElement);

    movieElement.querySelector('.edit-btn').addEventListener('click', function() {
      editMoviePrompt(movie.id, movie.title, movie.year, movie.genre);
    });
    movieElement.querySelector('.delete-btn').addEventListener('click', function() {
      deleteMovie(movie.id);
    });
  });
}

// ----- FETCH MOVIES -----

function fetchMovies() {
  if (!useApi) {
    loadMoviesFromStorage();
    return;
  }

  fetch(API_URL)
    .then(response => {
      if (!response.ok) throw new Error('API response not OK');
      return response.json();
    })
    .then(movies => {
      allMovies = movies;
      renderMovies(allMovies);
    })
    .catch(error => {
      console.error('Error fetching movies:', error);
      console.warn('Falling back to localStorage');
      useApi = false;
      loadMoviesFromStorage();
    });
}

// ----- ADD MOVIE -----

form.addEventListener('submit', function(event) {
  event.preventDefault();
  const newMovie = {
    id: Date.now(), // unique id for localStorage fallback
    title: document.getElementById('title').value,
    genre: document.getElementById('genre').value,
    year: parseInt(document.getElementById('year').value)
  };

  if (useApi) {
    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMovie),
    })
    .then(response => {
      if (!response.ok) throw new Error('Failed to add movie');
      return response.json();
    })
    .then(() => {
      form.reset();
      fetchMovies();
    })
    .catch(error => {
      console.error('Error adding movie:', error);
      console.warn('Falling back to localStorage');
      useApi = false;
      addMovieLocal(newMovie);
    });
  } else {
    addMovieLocal(newMovie);
  }
});

function addMovieLocal(movie) {
  allMovies.push(movie);
  saveMoviesToStorage();
  renderMovies(allMovies);
  form.reset();
}

// ----- EDIT MOVIE -----

function editMoviePrompt(id, currentTitle, currentYear, currentGenre) {
  const newTitle = prompt('Enter new Title:', currentTitle);
  const newYearStr = prompt('Enter new Year:', currentYear);
  const newGenre = prompt('Enter new Genre:', currentGenre);
  if (newTitle && newYearStr && newGenre) {
    const updatedMovie = {
      id: id,
      title: newTitle,
      year: parseInt(newYearStr),
      genre: newGenre
    };
    updateMovie(id, updatedMovie);
  }
}

function updateMovie(movieId, updatedMovieData) {
  if (useApi) {
    fetch(`${API_URL}/${movieId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedMovieData),
    })
    .then(response => {
      if (!response.ok) throw new Error('Failed to update movie');
      return response.json();
    })
    .then(() => {
      fetchMovies();
    })
    .catch(error => {
      console.error('Error updating movie:', error);
      console.warn('Falling back to localStorage');
      useApi = false;
      updateMovieLocal(movieId, updatedMovieData);
    });
  } else {
    updateMovieLocal(movieId, updatedMovieData);
  }
}

function updateMovieLocal(id, updatedData) {
  allMovies = allMovies.map(movie => movie.id === id ? updatedData : movie);
  saveMoviesToStorage();
  renderMovies(allMovies);
}

// ----- DELETE MOVIE -----

function deleteMovie(movieId) {
  if (useApi) {
    fetch(`${API_URL}/${movieId}`, { method: 'DELETE' })
      .then(response => {
        if (!response.ok) throw new Error('Failed to delete movie');
        fetchMovies();
      })
      .catch(error => {
        console.error('Error deleting movie:', error);
        console.warn('Falling back to localStorage');
        useApi = false;
        deleteMovieLocal(movieId);
      });
  } else {
    deleteMovieLocal(movieId);
  }
}

function deleteMovieLocal(id) {
  allMovies = allMovies.filter(movie => movie.id !== id);
  saveMoviesToStorage();
  renderMovies(allMovies);
}

// ----- SEARCH FUNCTION -----

searchInput.addEventListener('input', function() {
  const searchTerm = searchInput.value.toLowerCase();
  const filteredMovies = allMovies.filter(movie => {
    const titleMatch = movie.title.toLowerCase().includes(searchTerm);
    const genreMatch = movie.genre.toLowerCase().includes(searchTerm);
    return titleMatch || genreMatch;
  });
  renderMovies(filteredMovies);
});

// ----- INITIAL LOAD -----

fetchMovies();
