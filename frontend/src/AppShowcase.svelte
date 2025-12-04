<script>
  import { onMount } from 'svelte';
  import WRX3DViewer from './WRX3DViewer.svelte';
  import StatusModal from './StatusModal.svelte';

  const API_URL = 'http://localhost:8351/api';

  let parts = [];
  let currentPartIndex = 0;
  let loading = true;
  let showStatusModal = false;
  let highlightedCategory = null;
  let autoRotateInterval;

  onMount(async () => {
    await fetchParts();
    startAutoRotate();

    return () => {
      if (autoRotateInterval) clearInterval(autoRotateInterval);
    };
  });

  async function fetchParts() {
    loading = true;
    try {
      const response = await fetch(`${API_URL}/parts`);
      parts = await response.json();
      parts = parts.filter(p => p.price > 0);
    } catch (error) {
      console.error('Failed to fetch parts:', error);
    } finally {
      loading = false;
    }
  }

  function startAutoRotate() {
    autoRotateInterval = setInterval(() => {
      if (parts.length > 0) {
        currentPartIndex = (currentPartIndex + 1) % parts.length;
        highlightedCategory = parts[currentPartIndex].category;
      }
    }, 5000);
  }

  function previousPart() {
    if (parts.length > 0) {
      currentPartIndex = (currentPartIndex - 1 + parts.length) % parts.length;
      highlightedCategory = parts[currentPartIndex].category;
    }
  }

  function nextPart() {
    if (parts.length > 0) {
      currentPartIndex = (currentPartIndex + 1) % parts.length;
      highlightedCategory = parts[currentPartIndex].category;
    }
  }

  $: currentPart = parts[currentPartIndex] || null;
  $: totalParts = parts.length;
  $: totalValue = parts.reduce((sum, p) => sum + p.discountedPrice, 0);
  $: totalPower = parts.reduce((sum, p) => sum + p.powerGain, 0);
</script>

<main class="showcase">
  <!-- Header -->
  <header class="showcase-header">
    <div class="header-glow"></div>
    <h1 class="title">
      <span class="title-auto">AUTO</span><span class="title-tuner">TUNER</span>
    </h1>
    <p class="subtitle">2008 SUBARU WRX PRICE TRACKER</p>
  </header>

  <!-- Stats Bar -->
  <div class="stats-bar">
    <div class="stat">
      <div class="stat-label">TRACKED PARTS</div>
      <div class="stat-value">{totalParts}</div>
    </div>
    <div class="stat">
      <div class="stat-label">TOTAL VALUE</div>
      <div class="stat-value">${totalValue.toFixed(2)}</div>
    </div>
    <div class="stat">
      <div class="stat-label">POWER AVAILABLE</div>
      <div class="stat-value">+{totalPower} HP</div>
    </div>
  </div>

  {#if loading}
    <div class="loading-screen">
      <div class="loading-spinner"></div>
      <p>LOADING PARTS...</p>
    </div>
  {:else if parts.length === 0}
    <div class="empty-state">
      <p>📊 NO PARTS TRACKED YET</p>
      <p class="subtitle-small">Add parts from your spreadsheet using the price tracker</p>
    </div>
  {:else}
    <!-- Viewer Section -->
    <div class="viewer-section">
      <!-- Part Image on Left (Big) -->
      {#if currentPart}
        <div class="part-image-large">
          <img src={currentPart.imageUrl} alt={currentPart.name} />
          {#if currentPart.discount > 0}
            <div class="discount-badge">{currentPart.discount}% OFF</div>
          {/if}
        </div>

        <!-- Right Side: 3D Car Model + Info -->
        <div class="right-panel">
          <!-- 3D Viewer -->
          <WRX3DViewer {highlightedCategory} />

          <!-- Part Info Card -->
          <div class="part-info-card">
            <div class="card-header">
              <h3 class="part-name">{currentPart.name}</h3>
              <span class="part-category">{currentPart.category.toUpperCase()}</span>
            </div>

            <div class="card-body">
              <p class="manufacturer">{currentPart.manufacturer}</p>

              <div class="price-section">
                <div class="price-row">
                  <span class="price-label">Current:</span>
                  <span class="price-value">${currentPart.discountedPrice.toFixed(2)}</span>
                </div>
                {#if currentPart.discount > 0}
                  <div class="price-row discount">
                    <span class="price-label">Original:</span>
                    <span class="price-original">${currentPart.price.toFixed(2)}</span>
                  </div>
                {/if}
              </div>

              {#if currentPart.powerGain > 0}
                <div class="power-gain">
                  <span class="icon">⚡</span>
                  <span class="text">+{currentPart.powerGain} HP</span>
                </div>
              {/if}

              <a href={currentPart.url} target="_blank" class="view-btn">View Part</a>
            </div>
          </div>
        </div>
      {/if}

      <!-- Navigation Controls -->
      <div class="controls">
        <button class="nav-btn" on:click={previousPart}>← PREV</button>
        <span class="counter">{currentPartIndex + 1} / {totalParts}</span>
        <button class="nav-btn" on:click={nextPart}>NEXT →</button>
      </div>
    </div>
  {/if}

  <!-- Sales Button -->
  <button class="settings-cog" on:click={() => (showStatusModal = true)} title="Price Deals">
    🔥
  </button>

  <!-- Status Modal -->
  <StatusModal bind:isOpen={showStatusModal} />
</main>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    overflow: hidden;
    background: #000;
    color: #fff;
    font-family: 'Rajdhani', sans-serif;
  }

  .showcase {
    min-height: 100vh;
    background:
      linear-gradient(135deg, #000 0%, #1a0a0a 50%, #000 100%),
      radial-gradient(circle at 20% 50%, rgba(255, 20, 20, 0.1) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(255, 140, 0, 0.1) 0%, transparent 50%);
    background-attachment: fixed;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  /* Header */
  .showcase-header {
    position: relative;
    text-align: center;
    padding: 2rem;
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
    font-size: 3rem;
    font-weight: 900;
    letter-spacing: 0.15em;
    margin: 0;
    text-shadow: 0 0 30px rgba(255, 50, 0, 0.8);
    position: relative;
    z-index: 1;
  }

  .title-auto {
    color: #ff3200;
  }

  .title-tuner {
    color: #ff8c00;
  }

  .subtitle {
    font-family: 'Rajdhani', sans-serif;
    font-size: 0.85rem;
    letter-spacing: 0.2em;
    color: #ff8c00;
    margin: 0.5rem 0 0 0;
    text-transform: uppercase;
    text-shadow: 0 0 10px rgba(255, 140, 0, 0.5);
  }

  /* Stats Bar */
  .stats-bar {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    padding: 2rem;
    background: linear-gradient(90deg, rgba(255, 50, 0, 0.05) 0%, transparent 100%);
    border-bottom: 1px solid rgba(255, 50, 0, 0.2);
  }

  .stat {
    padding: 1rem;
    background: rgba(255, 50, 0, 0.1);
    border: 1px solid rgba(255, 50, 0, 0.3);
    border-radius: 8px;
  }

  .stat-label {
    font-size: 0.75rem;
    letter-spacing: 0.1em;
    color: #888;
    text-transform: uppercase;
    margin-bottom: 0.5rem;
  }

  .stat-value {
    font-family: 'Orbitron', sans-serif;
    font-size: 1.5rem;
    font-weight: 700;
    color: #0f0;
    text-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
  }

  /* Loading */
  .loading-screen {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    gap: 1.5rem;
  }

  .loading-spinner {
    width: 50px;
    height: 50px;
    border: 3px solid #1a1a1a;
    border-top-color: #ff3200;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .loading-screen p {
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: #ff8c00;
  }

  /* Empty State */
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    gap: 1rem;
    text-align: center;
    color: #888;
  }

  .empty-state p {
    margin: 0;
    font-size: 1.2rem;
  }

  .subtitle-small {
    font-size: 0.85rem !important;
  }

  /* Viewer Section */
  .viewer-section {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: 2rem;
    padding: 2rem;
    flex: 1;
    max-height: calc(100vh - 300px);
  }

  /* Part Image Large (Left) */
  .part-image-large {
    position: relative;
    background: #000;
    border: 2px solid rgba(255, 50, 0, 0.3);
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .part-image-large img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .part-image-large .discount-badge {
    position: absolute;
    top: 2rem;
    left: 2rem;
    background: #ff3200;
    color: #fff;
    padding: 0.8rem 1.5rem;
    border-radius: 20px;
    font-weight: 700;
    font-size: 1.1rem;
    box-shadow: 0 0 20px rgba(255, 50, 0, 0.8);
  }

  /* Right Panel */
  .right-panel {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  /* Part Info Card */
  .part-info-card {
    background: linear-gradient(135deg, rgba(255, 50, 0, 0.1) 0%, rgba(255, 140, 0, 0.05) 100%);
    border: 2px solid rgba(255, 50, 0, 0.3);
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
    padding: 1rem;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.5rem;
    margin-bottom: 0.8rem;
  }

  .part-name {
    margin: 0;
    font-size: 0.95rem;
    color: #fff;
    font-weight: 600;
    flex: 1;
  }

  .part-category {
    font-size: 0.65rem;
    letter-spacing: 0.1em;
    color: #ff8c00;
    background: rgba(255, 140, 0, 0.2);
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .card-body {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    font-size: 0.85rem;
  }

  .manufacturer {
    margin: 0;
    font-size: 0.85rem;
    color: #aaa;
  }

  .price-section {
    margin-bottom: 1rem;
  }

  .price-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
  }

  .price-label {
    color: #888;
  }

  .price-value {
    color: #0f0;
    font-weight: 700;
    font-size: 1.1rem;
    text-shadow: 0 0 10px rgba(0, 255, 0, 0.4);
  }

  .price-original {
    color: #999;
    text-decoration: line-through;
  }

  .price-row.discount {
    align-items: center;
    gap: 0.5rem;
  }

  .discount-badge {
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    color: #fff;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 700;
    margin-left: auto;
  }

  .power-gain {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: #ffff00;
    font-weight: 600;
    padding: 0.5rem;
    background: rgba(255, 255, 0, 0.1);
    border-radius: 6px;
  }

  .power-gain .icon {
    font-size: 1.2rem;
  }

  .view-btn {
    display: inline-block;
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    color: #fff;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    text-decoration: none;
    font-size: 0.85rem;
    font-weight: 600;
    transition: all 0.2s ease;
    text-align: center;
    margin-top: auto;
  }

  .view-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(255, 50, 0, 0.4);
  }

  /* Controls */
  .controls {
    grid-column: 1 / -1;
    display: flex;
    gap: 1rem;
    justify-content: center;
    align-items: center;
    padding: 1rem;
    margin-top: auto;
  }

  .nav-btn {
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    border: 2px solid #ff3200;
    color: #fff;
    padding: 0.8rem 1.5rem;
    border-radius: 8px;
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    font-size: 0.9rem;
    letter-spacing: 0.1em;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .nav-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 20px rgba(255, 50, 0, 0.4);
  }

  .counter {
    font-family: 'Orbitron', sans-serif;
    font-size: 1rem;
    font-weight: 700;
    color: #ff8c00;
    min-width: 60px;
    text-align: center;
  }

  /* Settings Cog */
  .settings-cog {
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 60px;
    height: 60px;
    border-radius: 50%;
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    border: 2px solid #ff3200;
    color: #fff;
    font-size: 1.8rem;
    cursor: pointer;
    z-index: 100;
    transition: all 0.3s ease;
    box-shadow: 0 5px 25px rgba(255, 50, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .settings-cog:hover {
    transform: scale(1.1);
    box-shadow: 0 8px 40px rgba(255, 50, 0, 0.6);
  }

  @media (max-width: 1024px) {
    .viewer-section {
      grid-template-columns: 1fr;
      max-height: none;
    }
  }

  @media (max-width: 768px) {
    .title {
      font-size: 2rem;
    }

    .subtitle {
      font-size: 0.75rem;
    }

    .stats-bar {
      padding: 1rem;
      gap: 0.5rem;
    }

    .viewer-section {
      padding: 1rem;
      gap: 1rem;
    }
  }
</style>
