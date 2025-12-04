<script>
  import { onMount } from 'svelte';

  const API_URL = 'http://localhost:8351/api';

  let parts = [];
  let selectedParts = [];
  let buildStats = null;
  let loading = true;
  let activeCategory = 'all';

  const categories = [
    { id: 'all', name: 'ALL PARTS', icon: '🔧' },
    { id: 'engine', name: 'ENGINE', icon: '🔩' },
    { id: 'intake', name: 'INTAKE', icon: '💨' },
    { id: 'exhaust', name: 'EXHAUST', icon: '🔥' },
    { id: 'turbo', name: 'TURBO', icon: '⚡' },
    { id: 'cooling', name: 'COOLING', icon: '❄️' },
    { id: 'tuning', name: 'TUNING', icon: '💻' },
    { id: 'drivetrain', name: 'DRIVETRAIN', icon: '⚙️' },
    { id: 'suspension', name: 'SUSPENSION', icon: '🏎️' },
    { id: 'wheels', name: 'WHEELS', icon: '🎯' },
    { id: 'interior', name: 'INTERIOR', icon: '🪑' },
    { id: 'exterior', name: 'EXTERIOR', icon: '🚗' },
    { id: 'fuel', name: 'FUEL', icon: '⛽' }
  ];

  onMount(async () => {
    await fetchParts();
  });

  async function fetchParts(category = 'all') {
    loading = true;
    try {
      const url = category === 'all'
        ? `${API_URL}/parts`
        : `${API_URL}/parts/category/${category}`;

      const response = await fetch(url);
      parts = await response.json();
    } catch (error) {
      console.error('Failed to fetch parts:', error);
    } finally {
      loading = false;
    }
  }

  function selectCategory(category) {
    activeCategory = category;
    fetchParts(category);
  }

  function togglePart(part) {
    const index = selectedParts.findIndex(p => p.id === part.id);

    if (index > -1) {
      selectedParts = selectedParts.filter(p => p.id !== part.id);
    } else {
      selectedParts = [...selectedParts, part];
    }

    calculateBuild();
  }

  function isSelected(partId) {
    return selectedParts.some(p => p.id === partId);
  }

  async function calculateBuild() {
    if (selectedParts.length === 0) {
      buildStats = null;
      return;
    }

    try {
      const response = await fetch(`${API_URL}/build/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partIds: selectedParts.map(p => p.id) })
      });

      buildStats = await response.json();
    } catch (error) {
      console.error('Failed to calculate build:', error);
    }
  }

  function clearBuild() {
    selectedParts = [];
    buildStats = null;
  }
</script>

<main>
  <!-- Header -->
  <header class="header">
    <div class="header-glow"></div>
    <h1 class="title">
      <span class="title-auto">AUTO</span><span class="title-tuner">TUNER</span>
    </h1>
    <p class="subtitle">2008 SUBARU WRX BUILD PLANNER</p>
  </header>

  <!-- Stats Panel -->
  {#if buildStats}
    <div class="stats-panel">
      <div class="stat-item">
        <div class="stat-label">PARTS</div>
        <div class="stat-value">{buildStats.partCount}</div>
      </div>
      <div class="stat-item highlight">
        <div class="stat-label">POWER</div>
        <div class="stat-value">
          {buildStats.estimatedPower}<span class="unit">HP</span>
          <span class="gain">+{buildStats.totalPowerGain}</span>
        </div>
      </div>
      <div class="stat-item highlight">
        <div class="stat-label">TORQUE</div>
        <div class="stat-value">
          {buildStats.estimatedTorque}<span class="unit">LB-FT</span>
          <span class="gain">+{buildStats.totalTorqueGain}</span>
        </div>
      </div>
      <div class="stat-item">
        <div class="stat-label">TOTAL COST</div>
        <div class="stat-value">${buildStats.totalCost.toFixed(2)}</div>
      </div>
      {#if buildStats.totalSavings > 0}
        <div class="stat-item">
          <div class="stat-label">SAVINGS</div>
          <div class="stat-value saved">${buildStats.totalSavings.toFixed(2)}</div>
        </div>
      {/if}
      <button class="clear-btn" on:click={clearBuild}>CLEAR BUILD</button>
    </div>
  {/if}

  <!-- Categories -->
  <nav class="categories">
    {#each categories as cat}
      <button
        class="category-btn"
        class:active={activeCategory === cat.id}
        on:click={() => selectCategory(cat.id)}
      >
        <span class="cat-icon">{cat.icon}</span>
        <span class="cat-name">{cat.name}</span>
      </button>
    {/each}
  </nav>

  <!-- Parts Grid -->
  <div class="parts-container">
    {#if loading}
      <div class="loading">LOADING PARTS...</div>
    {:else if parts.length === 0}
      <div class="no-parts">NO PARTS FOUND</div>
    {:else}
      <div class="parts-grid">
        {#each parts as part}
          <div
            class="part-card"
            class:selected={isSelected(part.id)}
            on:click={() => togglePart(part)}
          >
            {#if isSelected(part.id)}
              <div class="selected-badge">✓ ADDED</div>
            {/if}

            <div class="part-image">
              <img src={part.imageUrl} alt={part.name} />
              {#if part.discount > 0}
                <div class="discount-badge">{part.discount}% OFF</div>
              {/if}
            </div>

            <div class="part-info">
              <div class="part-brand">{part.brand}</div>
              <h3 class="part-name">{part.name}</h3>
              <div class="part-category">{part.category.toUpperCase()}</div>

              <div class="part-stats">
                {#if part.powerGain > 0}
                  <div class="stat-chip">⚡ +{part.powerGain}HP</div>
                {/if}
                {#if part.torqueGain > 0}
                  <div class="stat-chip">💪 +{part.torqueGain}TQ</div>
                {/if}
              </div>

              <div class="part-price">
                {#if part.discount > 0}
                  <span class="price-original">${part.price.toFixed(2)}</span>
                  <span class="price-sale">${part.discountedPrice.toFixed(2)}</span>
                {:else}
                  <span class="price-current">${part.price.toFixed(2)}</span>
                {/if}
              </div>

              <a href={part.url} target="_blank" class="view-link" on:click|stopPropagation>
                VIEW PART →
              </a>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</main>

<style>
  :global(*) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  :global(body) {
    background: #000;
    color: #fff;
    font-family: 'Rajdhani', sans-serif;
    overflow-x: hidden;
  }

  main {
    min-height: 100vh;
    background:
      linear-gradient(135deg, #000 0%, #1a0a0a 50%, #000 100%),
      radial-gradient(circle at 20% 50%, rgba(255, 20, 20, 0.1) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(255, 140, 0, 0.1) 0%, transparent 50%);
    background-attachment: fixed;
  }

  /* Header */
  .header {
    position: relative;
    text-align: center;
    padding: 3rem 2rem 2rem;
    overflow: hidden;
  }

  .header-glow {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 100%;
    height: 200%;
    background: radial-gradient(ellipse at top, rgba(255, 50, 0, 0.3) 0%, transparent 60%);
    pointer-events: none;
  }

  .title {
    font-family: 'Orbitron', sans-serif;
    font-size: 5rem;
    font-weight: 900;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    position: relative;
    z-index: 1;
    text-shadow:
      0 0 20px rgba(255, 50, 0, 0.8),
      0 0 40px rgba(255, 100, 0, 0.6),
      0 0 60px rgba(255, 50, 0, 0.4);
    animation: glow 2s ease-in-out infinite alternate;
  }

  .title-auto {
    color: #ff3200;
  }

  .title-tuner {
    color: #ff8c00;
  }

  .subtitle {
    font-size: 1.2rem;
    letter-spacing: 0.3em;
    color: #888;
    margin-top: 0.5rem;
    text-shadow: 0 0 10px rgba(255, 140, 0, 0.5);
  }

  @keyframes glow {
    from {
      text-shadow:
        0 0 20px rgba(255, 50, 0, 0.8),
        0 0 40px rgba(255, 100, 0, 0.6),
        0 0 60px rgba(255, 50, 0, 0.4);
    }
    to {
      text-shadow:
        0 0 30px rgba(255, 50, 0, 1),
        0 0 60px rgba(255, 100, 0, 0.8),
        0 0 80px rgba(255, 50, 0, 0.6);
    }
  }

  /* Stats Panel */
  .stats-panel {
    display: flex;
    gap: 1rem;
    padding: 2rem;
    max-width: 1400px;
    margin: 0 auto;
    flex-wrap: wrap;
    justify-content: center;
  }

  .stat-item {
    background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%);
    border: 2px solid #333;
    border-radius: 12px;
    padding: 1.5rem 2rem;
    min-width: 150px;
    text-align: center;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  }

  .stat-item.highlight {
    border-color: #ff3200;
    box-shadow:
      0 4px 20px rgba(255, 50, 0, 0.3),
      inset 0 0 30px rgba(255, 50, 0, 0.1);
  }

  .stat-label {
    font-size: 0.9rem;
    color: #888;
    letter-spacing: 0.2em;
    margin-bottom: 0.5rem;
  }

  .stat-value {
    font-family: 'Orbitron', sans-serif;
    font-size: 2rem;
    font-weight: 700;
    color: #ff8c00;
  }

  .stat-value .unit {
    font-size: 1rem;
    color: #666;
    margin-left: 0.3rem;
  }

  .stat-value .gain {
    display: block;
    font-size: 1.2rem;
    color: #0f0;
    margin-top: 0.3rem;
  }

  .stat-value.saved {
    color: #0f0;
  }

  .clear-btn {
    background: linear-gradient(135deg, #ff3200 0%, #cc0000 100%);
    border: none;
    border-radius: 8px;
    padding: 1rem 2rem;
    color: #fff;
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    font-size: 1rem;
    letter-spacing: 0.1em;
    cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 4px 15px rgba(255, 50, 0, 0.4);
  }

  .clear-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 25px rgba(255, 50, 0, 0.6);
  }

  /* Categories */
  .categories {
    display: flex;
    gap: 0.5rem;
    padding: 2rem;
    max-width: 1400px;
    margin: 0 auto;
    overflow-x: auto;
    scrollbar-width: thin;
    scrollbar-color: #ff3200 #1a1a1a;
  }

  .category-btn {
    background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%);
    border: 2px solid #333;
    border-radius: 8px;
    padding: 0.8rem 1.5rem;
    color: #888;
    font-family: 'Rajdhani', sans-serif;
    font-weight: 700;
    font-size: 0.9rem;
    letter-spacing: 0.1em;
    cursor: pointer;
    transition: all 0.3s ease;
    white-space: nowrap;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .category-btn:hover {
    border-color: #ff8c00;
    color: #ff8c00;
  }

  .category-btn.active {
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    border-color: #ff3200;
    color: #fff;
    box-shadow: 0 0 20px rgba(255, 50, 0, 0.5);
  }

  .cat-icon {
    font-size: 1.2rem;
  }

  /* Parts Grid */
  .parts-container {
    padding: 2rem;
    max-width: 1400px;
    margin: 0 auto;
  }

  .parts-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 2rem;
  }

  .part-card {
    background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%);
    border: 2px solid #333;
    border-radius: 12px;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.3s ease;
    position: relative;
  }

  .part-card:hover {
    transform: translateY(-5px);
    border-color: #ff8c00;
    box-shadow: 0 10px 40px rgba(255, 140, 0, 0.3);
  }

  .part-card.selected {
    border-color: #0f0;
    box-shadow: 0 10px 40px rgba(0, 255, 0, 0.3);
  }

  .selected-badge {
    position: absolute;
    top: 1rem;
    right: 1rem;
    background: #0f0;
    color: #000;
    padding: 0.5rem 1rem;
    border-radius: 20px;
    font-weight: 700;
    font-size: 0.8rem;
    z-index: 10;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.6);
  }

  .part-image {
    position: relative;
    height: 200px;
    background: #000;
    overflow: hidden;
  }

  .part-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }

  .part-card:hover .part-image img {
    transform: scale(1.1);
  }

  .discount-badge {
    position: absolute;
    top: 1rem;
    left: 1rem;
    background: #ff3200;
    color: #fff;
    padding: 0.5rem 1rem;
    border-radius: 20px;
    font-weight: 700;
    font-size: 0.9rem;
    box-shadow: 0 0 15px rgba(255, 50, 0, 0.6);
  }

  .part-info {
    padding: 1.5rem;
  }

  .part-brand {
    color: #ff8c00;
    font-size: 0.8rem;
    letter-spacing: 0.2em;
    font-weight: 700;
  }

  .part-name {
    font-family: 'Orbitron', sans-serif;
    font-size: 1.2rem;
    font-weight: 700;
    margin: 0.5rem 0;
    color: #fff;
  }

  .part-category {
    color: #666;
    font-size: 0.8rem;
    letter-spacing: 0.1em;
  }

  .part-stats {
    display: flex;
    gap: 0.5rem;
    margin: 1rem 0;
  }

  .stat-chip {
    background: rgba(255, 140, 0, 0.2);
    border: 1px solid #ff8c00;
    border-radius: 15px;
    padding: 0.3rem 0.8rem;
    font-size: 0.8rem;
    color: #ff8c00;
  }

  .part-price {
    margin: 1rem 0;
    font-family: 'Orbitron', sans-serif;
  }

  .price-original {
    color: #666;
    text-decoration: line-through;
    margin-right: 0.5rem;
  }

  .price-sale {
    color: #0f0;
    font-size: 1.5rem;
    font-weight: 700;
  }

  .price-current {
    color: #ff8c00;
    font-size: 1.5rem;
    font-weight: 700;
  }

  .view-link {
    display: inline-block;
    color: #ff8c00;
    text-decoration: none;
    font-weight: 700;
    letter-spacing: 0.1em;
    margin-top: 0.5rem;
    transition: color 0.3s ease;
  }

  .view-link:hover {
    color: #fff;
  }

  .loading, .no-parts {
    text-align: center;
    font-family: 'Orbitron', sans-serif;
    font-size: 2rem;
    color: #ff8c00;
    padding: 4rem;
    letter-spacing: 0.2em;
  }

  @media (max-width: 768px) {
    .title {
      font-size: 3rem;
    }

    .parts-grid {
      grid-template-columns: 1fr;
    }

    .categories {
      padding: 1rem;
    }

    .stats-panel {
      padding: 1rem;
    }
  }
</style>
