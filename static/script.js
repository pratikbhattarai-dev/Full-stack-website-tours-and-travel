// =========================================================
// TRAILFLAG — site interactions
// 1. Destination search/filter
// 2. Trip planner / itinerary builder (the trail)
// 3. Booking form validation + confirmation
// 4. Small navbar-on-scroll polish
// =========================================================

document.addEventListener('DOMContentLoaded', function () {

  /* ---------- 1. Destination search ---------- */
  const searchInput = document.getElementById('destinationSearch');
  const destCards = Array.from(document.querySelectorAll('.dest-card'));
  const noResults = document.getElementById('noResults');

  function filterDestinations() {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    destCards.forEach(function (card) {
      const name = card.querySelector('h3').textContent.toLowerCase();
      const tags = (card.dataset.tags || '').toLowerCase();
      const matches = query === '' || name.includes(query) || tags.includes(query);
      card.classList.toggle('d-none', !matches);
      if (matches) visibleCount++;
    });

    noResults.classList.toggle('d-none', visibleCount !== 0);
  }

  searchInput.addEventListener('input', filterDestinations);

  /* ---------- 2. Trip planner / itinerary builder ---------- */
  const trailList = document.getElementById('trailList');
  const trailEmpty = document.getElementById('trailEmpty');
  const totalDaysEl = document.getElementById('totalDays');
  const totalPriceEl = document.getElementById('totalPrice');

  let itinerary = []; // { name, days, price }

  function renderTrail() {
    trailList.innerHTML = '';

    if (itinerary.length === 0) {
      trailList.appendChild(trailEmpty);
      trailEmpty.classList.remove('d-none');
    } else {
      trailEmpty.classList.add('d-none');

      itinerary.forEach(function (stop, index) {
        const row = document.createElement('div');
        row.className = 'waypoint';
        row.innerHTML =
          '<span class="waypoint-marker">' + (index + 1) + '</span>' +
          '<div>' +
            '<div class="waypoint-name">' + stop.name + '</div>' +
            '<div class="waypoint-meta">' + stop.days + ' day' + (stop.days == 1 ? '' : 's') + ' &middot; $' + stop.price + '</div>' +
          '</div>' +
          '<button class="waypoint-remove" type="button" aria-label="Remove ' + stop.name + '" data-index="' + index + '">&times;</button>';
        trailList.appendChild(row);
      });
    }

    const totalDays = itinerary.reduce(function (sum, s) { return sum + Number(s.days); }, 0);
    const totalPrice = itinerary.reduce(function (sum, s) { return sum + Number(s.price); }, 0);
    totalDaysEl.textContent = totalDays;
    totalPriceEl.textContent = '$' + totalPrice;
  }

  function addStop(name, days, price) {
    itinerary.push({ name: name, days: Number(days), price: Number(price) });
    renderTrail();
  }

  // remove waypoint (event delegation, since rows are re-created)
  trailList.addEventListener('click', function (e) {
    const btn = e.target.closest('.waypoint-remove');
    if (!btn) return;
    itinerary.splice(Number(btn.dataset.index), 1);
    renderTrail();
  });

  // "Add to itinerary" on each package card
  document.querySelectorAll('.add-itinerary-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = btn.closest('.pkg-card');
      addStop(card.dataset.name, card.dataset.days, card.dataset.price);
      btn.textContent = 'Added ✓';
      btn.disabled = true;
      setTimeout(function () {
        btn.textContent = 'Add to itinerary';
        btn.disabled = false;
      }, 1400);
    });
  });

  // custom waypoint form
  document.getElementById('addCustomStop').addEventListener('click', function () {
    const nameInput = document.getElementById('customStop');
    const daysInput = document.getElementById('customDays');
    const priceInput = document.getElementById('customPrice');

    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      return;
    }

    addStop(name, daysInput.value || 1, priceInput.value || 0);
    nameInput.value = '';
    nameInput.focus();
  });

  renderTrail();

  /* ---------- "Use this itinerary for booking" ---------- */
  document.getElementById('useItineraryBtn').addEventListener('click', function () {
    const notes = document.getElementById('notes');
    const packageSelect = document.getElementById('packageSelect');

    if (itinerary.length === 0) {
      notes.placeholder = 'Add a waypoint above first, then bring it here.';
      document.getElementById('planner').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const lines = itinerary.map(function (stop, i) {
      return (i + 1) + '. ' + stop.name + ' — ' + stop.days + ' day(s), $' + stop.price;
    });
    const totalDays = itinerary.reduce(function (sum, s) { return sum + s.days; }, 0);
    const totalPrice = itinerary.reduce(function (sum, s) { return sum + s.price; }, 0);

    notes.value = 'Custom itinerary:\n' + lines.join('\n') +
      '\n\nTotal: ' + totalDays + ' days, $' + totalPrice + ' estimated.';

    packageSelect.value = 'Custom itinerary (see notes)';
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- 3. Booking form ---------- */
  const bookingForm = document.getElementById('bookingForm');
  const bookingSuccess = document.getElementById('bookingSuccess');

bookingForm.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!bookingForm.checkValidity()) {
        bookingForm.reportValidity();
        return;
    }

    const formData = new FormData(bookingForm);

    fetch('/book', {
        method: 'POST',
        body: formData
    })
    .then(function (response) {
        return response.text();
    })
    .then(function (data) {
        bookingSuccess.classList.remove('d-none');
        bookingSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
        bookingForm.reset();

        setTimeout(function () {
            bookingSuccess.classList.add('d-none');
        }, 6000);
    })
    .catch(function (error) {
        console.error('Error:', error);
        alert('Something went wrong. Please try again.');
    });
});

  /* ---------- 4. Navbar polish on scroll ---------- */
  const nav = document.getElementById('mainNav');
  window.addEventListener('scroll', function () {
    nav.style.boxShadow = window.scrollY > 30 ? '0 4px 16px -8px rgba(27,42,65,0.25)' : 'none';
  });

});
const searchBox = document.querySelector('input[name="q"]');
if (searchBox) {
    let timer;
    searchBox.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
            searchBox.closest('form').submit();
        }, 400);
    });
}
