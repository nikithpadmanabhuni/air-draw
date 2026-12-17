// AirDraw website reviews. Static site (no backend): reviews are emailed via
// FormSubmit AJAX, and only the visitor's own 4-5 star reviews are kept in
// localStorage and shown. 1-3 star feedback is emailed privately, never shown.
(function () {
  var KEY = 'airdraw-site-reviews';
  var rating = 0;

  var btn = document.createElement('button');
  btn.id = 'reviewBtn';
  btn.type = 'button';
  btn.textContent = '★ Review';
  btn.setAttribute('aria-haspopup', 'dialog');

  var panel = document.createElement('section');
  panel.id = 'reviewPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'reviewTitle');
  panel.innerHTML =
    '<button id="reviewClose" type="button" aria-label="Close reviews">×</button>' +
    '<h2 id="reviewTitle">Review AirDraw</h2>' +
    '<p>Tell us how AirDraw is working for you. Positive reviews are shown here.</p>' +
    '<form id="reviewForm">' +
    '<label for="reviewName">Your name</label>' +
    '<input id="reviewName" type="text" maxlength="60" autocomplete="name" required>' +
    '<label id="reviewRatingLabel">Your rating</label>' +
    '<div id="reviewStars" role="radiogroup" aria-labelledby="reviewRatingLabel"></div>' +
    '<label for="reviewText">Your review</label>' +
    '<textarea id="reviewText" maxlength="500" rows="4" required></textarea>' +
    '<div class="review-hp" aria-hidden="true"><label for="reviewWebsite">Website</label>' +
    '<input id="reviewWebsite" type="text" tabindex="-1" autocomplete="off"></div>' +
    '<p id="reviewMsg" role="status"></p>' +
    '<button id="reviewSubmit" type="submit">Send review</button>' +
    '</form>' +
    '<h3>What users say</h3><div id="reviewListWrap"></div>';

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var starsWrap = panel.querySelector('#reviewStars');
  for (var i = 1; i <= 5; i++) {
    (function (star) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = '★';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.setAttribute('aria-label', star + (star > 1 ? ' stars' : ' star'));
      b.addEventListener('click', function () {
        rating = star;
        Array.prototype.forEach.call(starsWrap.children, function (el, idx) {
          el.classList.toggle('on', idx < rating);
          el.setAttribute('aria-checked', idx + 1 === rating ? 'true' : 'false');
        });
      });
      starsWrap.appendChild(b);
    })(i);
  }

  function ownReviews() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(list) ? list.filter(function (r) { return r && r.rating >= 4; }) : [];
    } catch (e) { return []; }
  }

  function render() {
    var wrap = panel.querySelector('#reviewListWrap');
    wrap.textContent = '';
    var list = ownReviews();
    if (!list.length) {
      var p = document.createElement('p');
      p.textContent = 'No public reviews yet. Be the first to review AirDraw.';
      wrap.appendChild(p);
      return;
    }
    var ul = document.createElement('ul');
    ul.id = 'reviewList';
    list.slice(0, 12).forEach(function (r) {
      var li = document.createElement('li');
      var stars = document.createElement('p');
      stars.className = 'stars';
      stars.textContent = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      var txt = document.createElement('p');
      txt.className = 'txt';
      txt.textContent = '“' + r.text + '”';
      var who = document.createElement('p');
      who.className = 'who';
      who.textContent = r.name;
      li.appendChild(stars); li.appendChild(txt); li.appendChild(who);
      ul.appendChild(li);
    });
    wrap.appendChild(ul);
  }
  render();

  btn.addEventListener('click', function () { panel.classList.toggle('open'); });
  panel.querySelector('#reviewClose').addEventListener('click', function () {
    panel.classList.remove('open');
  });

  var clean = function (v, max) {
    return String(v || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  };

  panel.querySelector('#reviewForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var msg = panel.querySelector('#reviewMsg');
    var submitBtn = panel.querySelector('#reviewSubmit');
    msg.className = ''; msg.textContent = '';
    if (panel.querySelector('#reviewWebsite').value) {
      msg.className = 'ok'; msg.textContent = 'Thank you for your review.';
      return;
    }
    var name = clean(panel.querySelector('#reviewName').value, 60);
    var text = clean(panel.querySelector('#reviewText').value, 500);
    function fail(t) { msg.className = 'err'; msg.textContent = t; }
    if (name.length < 2) return fail('Please enter your name.');
    if (rating < 1 || rating > 5) return fail('Please choose a star rating.');
    if (text.length < 3) return fail('Please write a short review.');
    if (/https?:\/\/|www\./i.test(text) || /https?:\/\/|www\./i.test(name))
      return fail('Links are not allowed in reviews.');
    try {
      var last = Number(localStorage.getItem(KEY + '-at') || 0);
      if (Date.now() - last < 60000)
        return fail('Please wait a minute before sending another review.');
    } catch (e) { /* continue */ }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    fetch('https://formsubmit.co/ajax/hjkg67773@gmail.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: name,
        rating: rating + ' / 5 stars',
        review: text,
        site: 'AirDraw',
        _subject: 'New AirDraw review (' + rating + '/5)',
        _template: 'table',
        _captcha: 'false'
      })
    })
      .then(function (res) {
        if (!res.ok) throw new Error('send failed');
        try { localStorage.setItem(KEY + '-at', String(Date.now())); } catch (e) {}
        if (rating >= 4) {
          try {
            var list = ownReviews();
            list.unshift({ name: name, rating: rating, text: text });
            localStorage.setItem(KEY, JSON.stringify(list.slice(0, 12)));
          } catch (e) {}
          render();
          msg.className = 'ok';
          msg.textContent = 'Thank you! Your review is now shown below.';
        } else {
          msg.className = 'ok';
          msg.textContent = 'Thank you. Your feedback was sent privately to the team.';
        }
        event.target.reset();
        rating = 0;
        Array.prototype.forEach.call(starsWrap.children, function (el) {
          el.classList.remove('on');
          el.setAttribute('aria-checked', 'false');
        });
      })
      .catch(function () { fail('Could not send your review. Please try again.'); })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send review';
      });
  });
})();
