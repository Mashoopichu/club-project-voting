'use strict';

const STORAGE_KEY = 'club-idea-board-v1';
const ideaForm = document.querySelector('#idea-form');
const titleInput = document.querySelector('#idea-title');
const descriptionInput = document.querySelector('#idea-description');
const formMessage = document.querySelector('#form-message');
const ideasList = document.querySelector('#ideas-list');
const ideaCount = document.querySelector('#idea-count');
const sortSelect = document.querySelector('#sort-select');
const clearDemoButton = document.querySelector('#clear-demo');
const demoNote = document.querySelector('#demo-note');

const STARTER_IDEAS = [
  {
    id: 'demo-club-website',
    title: 'Build a club website',
    description: 'A simple home for meeting dates, project photos, and ways to join.',
    votes: 0,
    createdAt: Date.now() - 3000,
    isExample: true
  },
  {
    id: 'demo-build-night',
    title: 'Host a mini build night',
    description: 'Pick a small project, team up, and make something together in one meeting.',
    votes: 0,
    createdAt: Date.now() - 2000,
    isExample: true
  },
  {
    id: 'demo-club-sticker',
    title: 'Design a club sticker',
    description: 'Come up with a design as a group and make stickers to share at school.',
    votes: 0,
    createdAt: Date.now() - 1000,
    isExample: true
  }
];

function loadIdeas() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return STARTER_IDEAS.map((idea) => ({ ...idea }));

  const ideas = JSON.parse(saved);
  if (!Array.isArray(ideas) || !ideas.every((idea) =>
    idea && typeof idea.id === 'string' &&
    typeof idea.title === 'string' &&
    typeof idea.description === 'string' &&
    Number.isInteger(idea.votes) && idea.votes >= 0 &&
    Number.isFinite(idea.createdAt) &&
    (idea.isExample === undefined || typeof idea.isExample === 'boolean')
  )) {
    throw new Error('The saved idea board has an unexpected format.');
  }
  return ideas;
}

function saveIdeas() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
}

function showStorageError() {
  formMessage.textContent = 'Could not save this board in your browser. Check storage settings and try again.';
}

function renderIdeas() {
  const sortedIdeas = [...ideas].sort((a, b) => {
    if (sortSelect.value === 'newest') return b.createdAt - a.createdAt;
    return b.votes - a.votes || b.createdAt - a.createdAt;
  });

  ideaCount.textContent = `${ideas.length} ${ideas.length === 1 ? 'IDEA' : 'IDEAS'}`;
  const hasDemoIdeas = ideas.some((idea) => idea.isExample);
  clearDemoButton.hidden = !hasDemoIdeas;
  demoNote.hidden = !hasDemoIdeas;
  ideasList.replaceChildren();

  if (sortedIdeas.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✳';
    const heading = document.createElement('h3');
    heading.textContent = 'The board is yours.';
    const message = document.createElement('p');
    message.textContent = 'Add the first idea and get the conversation started.';
    emptyState.append(icon, heading, message);
    ideasList.append(emptyState);
    return;
  }

  for (const idea of sortedIdeas) {
    const card = document.createElement('article');
    card.className = 'idea-card';
    const copy = document.createElement('div');
    if (idea.isExample) {
      const badge = document.createElement('span');
      badge.className = 'demo-badge';
      badge.textContent = 'DEMO EXAMPLE';
      copy.append(badge);
    }
    const title = document.createElement('h3');
    title.textContent = idea.title;
    const description = document.createElement('p');
    description.textContent = idea.description;
    copy.append(title, description);

    const voteButton = document.createElement('button');
    voteButton.className = 'vote-button';
    voteButton.type = 'button';
    voteButton.dataset.ideaId = idea.id;
    voteButton.setAttribute('aria-label', `Add a vote to ${idea.title}`);
    const voteCount = document.createElement('strong');
    voteCount.textContent = String(idea.votes);
    const voteLabel = document.createElement('span');
    voteLabel.textContent = 'VOTES';
    voteButton.append(voteCount, voteLabel);
    card.append(copy, voteButton);
    ideasList.append(card);
  }
}

let ideas;
try {
  ideas = loadIdeas();
  renderIdeas();
} catch (error) {
  ideas = [];
  formMessage.textContent = 'Could not load the saved board. Your browser storage may be unavailable or damaged.';
  ideaForm.querySelector('button[type="submit"]').disabled = true;
  console.error(error);
}

ideaForm.addEventListener('submit', (event) => {
  event.preventDefault();
  formMessage.textContent = '';

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  if (!title || !description) {
    formMessage.textContent = 'Add both an idea name and a short description.';
    return;
  }

  const newIdea = {
    id: crypto.randomUUID(),
    title,
    description,
    votes: 0,
    createdAt: Date.now()
  };
  ideas.unshift(newIdea);

  try {
    saveIdeas();
  } catch (error) {
    ideas.shift();
    showStorageError();
    console.error(error);
    return;
  }

  ideaForm.reset();
  renderIdeas();
  titleInput.focus();
});

ideasList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-idea-id]');
  if (!button) return;

  const idea = ideas.find((item) => item.id === button.dataset.ideaId);
  if (!idea) return;
  idea.votes += 1;

  try {
    saveIdeas();
  } catch (error) {
    idea.votes -= 1;
    showStorageError();
    console.error(error);
    return;
  }

  formMessage.textContent = '';
  renderIdeas();
});

sortSelect.addEventListener('change', renderIdeas);

clearDemoButton.addEventListener('click', () => {
  const previousIdeas = ideas;
  ideas = ideas.filter((idea) => !idea.isExample);

  try {
    saveIdeas();
  } catch (error) {
    ideas = previousIdeas;
    showStorageError();
    console.error(error);
    return;
  }

  formMessage.textContent = 'Demo examples removed. Add your club’s real ideas to the board.';
  renderIdeas();
});
