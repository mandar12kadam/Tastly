const RECIPES = {
            'quick-pasta': {
                name: 'Quick Pasta Primavera',
                image: 'images/spaghetti day.jfif',
                fallbackImage: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=700&q=80',
                meta: '⏱ 15 min  ·  🔥 490 kcal  ·  🍝 Vegetarian',
                ingredients: [
                    '250g spaghetti or penne',
                    '2 tbsp olive oil',
                    '3 garlic cloves, minced',
                    '1 zucchini, sliced',
                    '1 bell pepper, diced',
                    '200g cherry tomatoes, halved',
                    'Salt, pepper, chilli flakes',
                    'Fresh basil & parmesan to serve'
                ],
                instructions: [
                    'Cook pasta in well-salted boiling water until al dente (about 9 min). Reserve ½ cup pasta water.',
                    'Heat olive oil in a large pan. Sauté garlic 30 seconds until fragrant.',
                    'Add zucchini and bell pepper, cook 3–4 min on high heat.',
                    'Toss in cherry tomatoes and cook 2 min until they just burst.',
                    'Add drained pasta and a splash of pasta water. Toss well to combine.',
                    'Season with salt, pepper, and chilli. Finish with fresh basil and parmesan.'
                ]
            },
        
            'protein-salad': {
                name: 'Protein Salad Bowl',
                image: 'images/proteinbowl.jpg',
                fallbackImage: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700&q=80',
                meta: '⏱ 20 min  ·  🔥 480 kcal  ·  💪 High Protein',
                ingredients: [
                    '150g grilled chicken breast (or chickpeas for veg)',
                    '2 cups mixed greens',
                    '½ cup quinoa, cooked',
                    '½ avocado, sliced',
                    '100g cherry tomatoes',
                    '2 tbsp tahini dressing',
                    'Lemon juice, salt, pepper',
                    'Pumpkin seeds for crunch'
                ],
                instructions: [
                    'Cook quinoa per packet instructions. Let cool slightly.',
                    'Grill chicken with salt, pepper, and a squeeze of lemon. Slice thinly.',
                    'Arrange greens as the base in a wide bowl.',
                    'Top with quinoa, chicken, avocado, and tomatoes.',
                    'Drizzle with tahini dressing and lemon juice.',
                    'Scatter pumpkin seeds on top and serve immediately.'
                ]
            },
            'breakfast-bowl': {
                name: 'Sunrise Breakfast Bowl',
                image: 'images/breakfastbowl.jpg',
                fallbackImage: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=700&q=80',
                meta: '⏱ 10 min  ·  🔥 340 kcal  ·  🌅 Vegetarian',
                ingredients: [
                    '½ cup rolled oats',
                    '1 cup warm milk or oat milk',
                    '1 banana, sliced',
                    'Handful of mixed berries',
                    '2 tbsp Greek yoghurt',
                    '1 tsp honey',
                    '1 tbsp chia seeds',
                    'Granola for topping'
                ],
                instructions: [
                    'Cook oats in warm milk over medium heat, stirring, for 3–4 minutes.',
                    'Pour into a bowl and top with a dollop of Greek yoghurt.',
                    'Arrange banana slices and berries on top.',
                    'Drizzle with honey and sprinkle chia seeds.',
                    'Add a handful of granola for crunch and serve warm.'
                ]
            },
            'taco-wraps': {
                name: 'Spicy Taco Wraps',
                image: 'images/Taco.jfif',
                fallbackImage: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=700&q=80',
                meta: '⏱ 15 min  ·  🔥 420 kcal  ·  🌮 Popular',
                ingredients: [
                    '200g minced chicken or black beans',
                    '4 small flour tortillas',
                    '1 tsp cumin, 1 tsp smoked paprika',
                    '½ red onion, diced',
                    '½ cup shredded cheddar',
                    'Salsa, sour cream, lime',
                    'Fresh coriander',
                    'Shredded lettuce'
                ],
                instructions: [
                    'Cook mince in a hot pan with cumin, paprika, salt, and pepper for 6–7 min.',
                    'Warm tortillas in a dry pan for 30 seconds per side.',
                    'Layer lettuce, seasoned mince, red onion, and cheese on each tortilla.',
                    'Top with salsa and a dollop of sour cream.',
                    'Squeeze lime over the top, add coriander, fold and serve.'
                ]
            },
            'matcha-latte': {
                name: 'Vanilla Iced Matcha Latte',
                image: 'images/icedlatte.jfif',
                fallbackImage: 'https://images.unsplash.com/photo-1606914501449-5a96b6ce24ca?w=700&q=80',
                meta: '⏱ 5 min  ·  🔥 180 kcal  ·  🍵 Drink',
                ingredients: [
                    '1 tsp high-quality matcha powder',
                    '2 tbsp hot water (not boiling)',
                    '200ml oat milk or whole milk',
                    '½ tsp vanilla extract',
                    '1–2 tsp honey or maple syrup',
                    'Ice cubes (plenty!)'
                ],
                instructions: [
                    'Sift matcha into a small bowl. Add hot water and whisk vigorously until smooth, no lumps.',
                    'Add vanilla extract and honey to the matcha and stir well.',
                    'Fill a tall glass with ice cubes.',
                    'Pour cold milk over the ice.',
                    'Pour the matcha concentrate over the milk — it will create a beautiful layer.',
                    'Stir gently before drinking. Enjoy immediately.'
                ]
            },
            'protein-salad': {
                name: 'Protein Salad Bowl',
                image: 'images/proteinbowl.jpg',
                fallbackImage: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700&q=80',
                meta: '⏱ 20 min  ·  🔥 480 kcal  ·  💪 High Protein',
                ingredients: [
                    '150g grilled chicken breast (or chickpeas for veg)',
                    '2 cups mixed greens',
                    '½ cup quinoa, cooked',
                    '½ avocado, sliced',
                    '100g cherry tomatoes',
                    '2 tbsp tahini dressing',
                    'Lemon juice, salt, pepper',
                    'Pumpkin seeds for crunch'
                ],
                instructions: [
                    'Cook quinoa per packet instructions. Let cool slightly.',
                    'Grill chicken with salt, pepper, and a squeeze of lemon. Slice thinly.',
                    'Arrange greens as the base in a wide bowl.',
                    'Top with quinoa, chicken, avocado, and tomatoes.',
                    'Drizzle with tahini dressing and lemon juice.',
                    'Scatter pumpkin seeds on top and serve immediately.'
                ]
            },
            'breakfast-bowl': {
                name: 'Sunrise Breakfast Bowl',
                image: 'images/breakfastbowl.jpg',
                fallbackImage: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=700&q=80',
                meta: '⏱ 10 min  ·  🔥 340 kcal  ·  🌅 Vegetarian',
                ingredients: [
                    '½ cup rolled oats',
                    '1 cup warm milk or oat milk',
                    '1 banana, sliced',
                    'Handful of mixed berries',
                    '2 tbsp Greek yoghurt',
                    '1 tsp honey',
                    '1 tbsp chia seeds',
                    'Granola for topping'
                ],
                instructions: [
                    'Cook oats in warm milk over medium heat, stirring, for 3–4 minutes.',
                    'Pour into a bowl and top with a dollop of Greek yoghurt.',
                    'Arrange banana slices and berries on top.',
                    'Drizzle with honey and sprinkle chia seeds.',
                    'Add a handful of granola for crunch and serve warm.'
                ]
            }
        };

        /* ════════════════════════════════════════
           CONFIG
        ════════════════════════════════════════ */
        const API_BASE = 'http://localhost:8000';

        /* ════════════════════════════════════════
           AUTH HELPER
        ════════════════════════════════════════ */
        function getUser() {
            const keys = ['loggedInUser', 'tastly_user', 'currentUser', 'user'];
            for (const key of keys) {
                try {
                    const u = JSON.parse(localStorage.getItem(key) || 'null');
                    if (u && u.id) return u;
                } catch {}
            }
            return null;
        }

        /* ════════════════════════════════════════
           FAVOURITES — backend-based
           We keep a local in-memory Set of recipe
           DB IDs (integers) so we don't hit the
           API on every button render.
        ════════════════════════════════════════ */

        // Maps slug → DB recipe id  (populated by lookupRecipeId)
        const slugToId = {};
        // Set of DB recipe ids that are currently favourited
        const favIds = new Set();

        // Resolve a carousel slug to a DB recipe id via name search
        async function lookupRecipeId(slug) {
            if (slugToId[slug]) return slugToId[slug];
            const recipe = RECIPES[slug];
            if (!recipe) return null;
            try {
                const res = await fetch(`${API_BASE}/recipes?search=${encodeURIComponent(recipe.name)}`);
                if (!res.ok) return null;
                const list = await res.json();
                // list may be an array or { recipes: [...] }
                const arr = Array.isArray(list) ? list : (list.recipes || []);
                const match = arr.find(r => r.name.trim().toLowerCase() === recipe.name.trim().toLowerCase());
                if (match) { slugToId[slug] = match.id; return match.id; }
            } catch {}
            return null;
        }

        function updateFavBadge() {
            const badge = document.getElementById('favBadge');
            const statCount = document.getElementById('statFavCount');
            const count = favIds.size;
            if (badge) {
                badge.textContent = count;
                badge.classList.add('bump');
                setTimeout(() => badge.classList.remove('bump'), 300);
            }
            if (statCount) statCount.textContent = count;
        }

        /* ════════════════════════════════════════
           MODAL
        ════════════════════════════════════════ */
        let currentRecipeSlug = null;

        async function openRecipeModal(recipeId) {
            const recipe = RECIPES[recipeId];
            if (!recipe) return;
            currentRecipeSlug = recipeId;

            // Populate
            const img = document.getElementById('recipeImage');
            img.src = recipe.image;
            img.onerror = () => { img.src = recipe.fallbackImage; };
            document.getElementById('recipeName').textContent = recipe.name;
            document.getElementById('recipeMeta').textContent = recipe.meta;

            const ingList = document.getElementById('recipeIngredients');
            ingList.innerHTML = recipe.ingredients.map(i => `<li>${i}</li>`).join('');

            const insList = document.getElementById('recipeInstructions');
            insList.innerHTML = recipe.instructions.map(s => `<li>${s}</li>`).join('');

            // Show modal immediately — fav state loads async below
            const favBtn = document.getElementById('modalFavBtn');
            favBtn.textContent = '🤍 Save to Favorites';
            favBtn.classList.remove('active');
            favBtn.disabled = false;

            document.getElementById('recipeModal').classList.remove('hidden');
            document.body.style.overflow = 'hidden';

            // Resolve actual fav state from backend
            const user = getUser();
            if (user) {
                const dbId = await lookupRecipeId(recipeId);
                if (dbId !== null) {
                    try {
                        const res = await fetch(`${API_BASE}/favourites/check/${user.id}/${dbId}`);
                        if (res.ok) {
                            const data = await res.json();
                            updateModalFavBtn(favBtn, data.is_favourite);
                            if (data.is_favourite) favIds.add(dbId); else favIds.delete(dbId);
                            updateFavBadge();
                        }
                    } catch {}
                }
            }
        }

        function closeModal() {
            document.getElementById('recipeModal').classList.add('hidden');
            document.body.style.overflow = '';
            currentRecipeSlug = null;
        }

        function updateModalFavBtn(btn, favoured) {
            btn.textContent = favoured ? '❤️ Saved to Favorites' : '🤍 Save to Favorites';
            btn.classList.toggle('active', favoured);
        }

        document.getElementById('modalClose').addEventListener('click', closeModal);
        document.getElementById('recipeModal').addEventListener('click', e => {
            if (e.target === document.getElementById('recipeModal')) closeModal();
        });

        document.getElementById('modalFavBtn').addEventListener('click', async () => {
            if (!currentRecipeSlug) return;
            const user = getUser();
            if (!user) { alert('Please log in to save favourites.'); return; }

            const dbId = await lookupRecipeId(currentRecipeSlug);
            if (!dbId) { alert('Recipe not found in the database.'); return; }

            const favBtn = document.getElementById('modalFavBtn');
            const currentlyFav = favIds.has(dbId);
            favBtn.disabled = true;

            try {
                if (currentlyFav) {
                    // REMOVE
                    const res = await fetch(`${API_BASE}/favourites/remove`, {
                        method: 'DELETE',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ user_id: user.id, recipe_id: dbId })
                    });
                    if (!res.ok) throw new Error();
                    favIds.delete(dbId);
                    updateModalFavBtn(favBtn, false);
                } else {
                    // ADD
                    const res = await fetch(`${API_BASE}/favourites/add`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ user_id: user.id, recipe_id: dbId })
                    });
                    if (!res.ok) throw new Error();
                    favIds.add(dbId);
                    updateModalFavBtn(favBtn, true);
                }
                updateFavBadge();
            } catch {
                alert('Could not update favourites. Please try again.');
            } finally {
                favBtn.disabled = false;
            }
        });

        // ESC to close
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

        /* ════════════════════════════════════════
           FAV TOGGLE BUTTONS ON CARDS
        ════════════════════════════════════════ */
        function syncFavToggles(recipeSlug, isSaved) {
            document.querySelectorAll(`.fav-toggle[data-recipe="${recipeSlug}"]`).forEach(btn => {
                btn.textContent = isSaved ? '❤️' : '🤍';
                btn.classList.toggle('active', isSaved);
            });
        }

        document.querySelectorAll('.fav-toggle').forEach(btn => {
            const id = btn.dataset.recipe;
            btn.addEventListener('click', async e => {
                e.stopPropagation();
                const user = getUser();
                if (!user) { alert('Please log in to save favourites.'); return; }
                const dbId = await lookupRecipeId(id);
                if (!dbId) return;
                const isSaved = favIds.has(dbId);
                btn.disabled = true;
                try {
                    if (isSaved) {
                        const res = await fetch(`${API_BASE}/favourites/remove`, {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ user_id: user.id, recipe_id: dbId })
                        });
                        if (!res.ok) throw new Error();
                        favIds.delete(dbId);
                        syncFavToggles(id, false);
                    } else {
                        const res = await fetch(`${API_BASE}/favourites/add`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ user_id: user.id, recipe_id: dbId })
                        });
                        if (!res.ok) throw new Error();
                        favIds.add(dbId);
                        syncFavToggles(id, true);
                    }
                    updateFavBadge();
                } catch {
                    alert('Could not update favourites. Please try again.');
                } finally {
                    btn.disabled = false;
                }
            });
        });

        /* ════════════════════════════════════════
           VIEW SUGGESTION BUTTONS → open modal
        ════════════════════════════════════════ */
        document.querySelectorAll('.view-suggestion').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                openRecipeModal(btn.dataset.recipe);
            });
        });

        // Clicking the card itself also opens modal
        document.querySelectorAll('.recipe-card').forEach(card => {
            card.addEventListener('click', () => openRecipeModal(card.dataset.recipe));
        });

        /* ════════════════════════════════════════
           CAROUSEL
        ════════════════════════════════════════ */
        const track = document.getElementById('carouselTrack');
        const slideWidth = () => track.querySelector('.slide').offsetWidth + 14; // 14 = gap
        let carouselIdx = 0;
        const totalSlides = track.querySelectorAll('.slide').length;

        function goToSlide(idx) {
            const max = totalSlides - Math.floor(track.parentElement.offsetWidth / slideWidth());
            carouselIdx = Math.max(0, Math.min(idx, max));
            track.style.transform = `translateX(-${carouselIdx * slideWidth()}px)`;
        }
        document.getElementById('carouselNext').addEventListener('click', () => goToSlide(carouselIdx + 1));
        document.getElementById('carouselPrev').addEventListener('click', () => goToSlide(carouselIdx - 1));

        // Auto-advance
        let autoplay = setInterval(() => {
    const max = totalSlides - Math.floor(track.parentElement.offsetWidth / slideWidth());
    if (carouselIdx < max) goToSlide(carouselIdx + 1);
    else clearInterval(autoplay);
}, 4200);
track.parentElement.addEventListener('mouseenter', () => clearInterval(autoplay));
track.parentElement.addEventListener('mouseleave', () => {
    const max = totalSlides - Math.floor(track.parentElement.offsetWidth / slideWidth());
    if (carouselIdx < max) {
        autoplay = setInterval(() => {
            const m = totalSlides - Math.floor(track.parentElement.offsetWidth / slideWidth());
            if (carouselIdx < m) goToSlide(carouselIdx + 1);
            else clearInterval(autoplay);
        }, 4200);
    }
});

        /* ════════════════════════════════════════
           SCROLL-BASED CARD REVEAL
        ════════════════════════════════════════ */
        const revealItems = document.querySelectorAll('.recipe-card, .stat-card');
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry, i) => {
                if (entry.isIntersecting) {
                    const idx = Array.from(revealItems).indexOf(entry.target);
                    setTimeout(() => entry.target.classList.add('revealed'), (idx % 5) * 80);
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        revealItems.forEach(el => revealObserver.observe(el));

        /* ════════════════════════════════════════
           CURSOR BADGE
        ════════════════════════════════════════ */
        const badge = document.getElementById('cursor-badge');
        const hoverImgs = document.querySelectorAll('.hover-img');
        let curX = 0, curY = 0, posX = 0, posY = 0;

        document.addEventListener('mousemove', e => { curX = e.clientX; curY = e.clientY; });
        hoverImgs.forEach(img => {
            img.addEventListener('mouseenter', () => badge.classList.add('visible'));
            img.addEventListener('mouseleave', () => badge.classList.remove('visible'));
        });

        (function loop() {
            posX += (curX - posX) * 0.18;
            posY += (curY - posY) * 0.18;
            badge.style.left = posX + 'px';
            badge.style.top = posY + 'px';
            requestAnimationFrame(loop);
        })();

        /* ════════════════════════════════════════
           SEARCH (filter recipe cards live)
        ════════════════════════════════════════ */
        document.getElementById('searchInput').addEventListener('input', function () {
            const q = this.value.toLowerCase().trim();
            document.querySelectorAll('.recipe-card').forEach(card => {
                const name = card.querySelector('h5').textContent.toLowerCase();
                const match = !q || name.includes(q);
                card.style.display = match ? '' : 'none';
            });
        });

        /* ════════════════════════════════════════
           INIT — load fav badge from backend
        ════════════════════════════════════════ */
        async function init() {
            const user = getUser();
            if (user) {
                try {
                    const res = await fetch(`${API_BASE}/favourites/${user.id}`);
                    if (res.ok) {
                        const favRecipes = await res.json();
                        favRecipes.forEach(r => favIds.add(r.id));
                        updateFavBadge();
                    }
                } catch {}
            } else {
                updateFavBadge();
            }
        }

        init();