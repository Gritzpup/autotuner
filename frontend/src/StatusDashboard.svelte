<script>
  import { onMount } from 'svelte';

  const API_URL = 'http://localhost:8351/api';

  let storeStatus = [];
  let syncMetadata = {};
  let loading = true;
  let error = null;
  let refreshInterval;

  onMount(async () => {
    await fetchStatus();
    // Auto-refresh every 30 seconds
    refreshInterval = setInterval(fetchStatus, 30000);

    return () => {
      if (refreshInterval) clearInterval(refreshInterval);
    };
  });

  async function fetchStatus() {
    try {
      const [statusRes, metadataRes] = await Promise.all([
        fetch(`${API_URL}/stores/status`),
        fetch(`${API_URL}/sync/metadata`)
      ]);

      const status = await statusRes.json();
      const metadata = await metadataRes.json();

      storeStatus = status.stores || [];
      syncMetadata = metadata || {};
      loading = false;
    } catch (err) {
      error = err.message;
      loading = false;
    }
  }

  function getTrafficLight(storeStatus) {
    switch (storeStatus) {
      case 'OK':
        return { color: '#0f0', label: 'Connected', icon: '🟢' };
      case 'API_BLOCKED':
        return { color: '#f00', label: 'API Blocked', icon: '🔴' };
      case 'ERROR':
        return { color: '#fa0', label: 'Error', icon: '🟡' };
      default:
        return { color: '#888', label: 'Unknown', icon: '⚪' };
    }
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  }
</script>

<main class="dashboard">
  <!-- Header -->
  <header class="dash-header">
    <div class="header-glow"></div>
    <h1 class="title">
      <span class="title-status">STATUS</span><span class="title-monitor">MONITOR</span>
    </h1>
    <p class="subtitle">SHOPIFY API INTEGRATION STATUS</p>
  </header>

  <!-- Sync Info -->
  {#if !loading && syncMetadata}
    <div class="sync-info">
      <div class="info-box">
        <div class="info-label">Last Sync</div>
        <div class="info-value">{formatDate(syncMetadata.lastSync)}</div>
      </div>
      <div class="info-box">
        <div class="info-label">Total Products</div>
        <div class="info-value">{syncMetadata.totalProducts || 0}</div>
      </div>
      <div class="info-box">
        <div class="info-label">Active Stores</div>
        <div class="info-value">{syncMetadata.activeStores || 0}/{syncMetadata.totalStores || 0}</div>
      </div>
    </div>
  {/if}

  {#if loading}
    <div class="loading">
      <div class="spinner"></div>
      <p>LOADING STATUS...</p>
    </div>
  {:else if error}
    <div class="error">
      <p>⚠️ Error: {error}</p>
    </div>
  {:else}
    <!-- Status Grid -->
    <div class="stores-grid">
      {#each storeStatus as store (store.store)}
        <div class="store-card">
          <div class="card-glow"></div>

          <!-- Traffic Light -->
          <div class="traffic-light">
            <div
              class="light"
              style="background: {getTrafficLight(store.status).color}; box-shadow: 0 0 15px {getTrafficLight(store.status).color}"
            >
              <div class="light-pulse"></div>
            </div>
            <div class="status-label">{getTrafficLight(store.status).label}</div>
          </div>

          <!-- Store Info -->
          <div class="store-info">
            <h2 class="store-name">{store.store}</h2>
            <div class="store-details">
              <div class="detail">
                <span class="label">Domain:</span>
                <span class="value">{store.domain || 'N/A'}</span>
              </div>
              <div class="detail">
                <span class="label">Products:</span>
                <span class="value">{store.productCount || 0}</span>
              </div>
              <div class="detail">
                <span class="label">Status:</span>
                <span class="value">{store.status}</span>
              </div>
            </div>
          </div>

          <!-- Message -->
          {#if store.message && store.message !== 'OK'}
            <div class="error-message">
              ⚠️ {store.message}
            </div>
          {/if}
        </div>
      {/each}
    </div>

    <!-- Summary -->
    <div class="summary">
      <div class="summary-stat">
        <div class="stat-number">{storeStatus.filter(s => s.status === 'OK').length}</div>
        <div class="stat-label">Connected Stores</div>
      </div>
      <div class="summary-stat">
        <div class="stat-number">{storeStatus.filter(s => s.status === 'API_BLOCKED').length}</div>
        <div class="stat-label">API Blocked</div>
      </div>
      <div class="summary-stat">
        <div class="stat-number">{storeStatus.filter(s => s.status === 'ERROR').length}</div>
        <div class="stat-label">Errors</div>
      </div>
    </div>
  {/if}

  <!-- Refresh Button -->
  <div class="controls">
    <button class="refresh-btn" on:click={fetchStatus} disabled={loading}>
      {loading ? 'SYNCING...' : '🔄 REFRESH'}
    </button>
  </div>
</main>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    overflow-x: hidden;
    background: #000;
    color: #fff;
    font-family: 'Rajdhani', sans-serif;
  }

  main {
    min-height: 100vh;
    background:
      linear-gradient(135deg, #000 0%, #1a0a0a 50%, #000 100%),
      radial-gradient(circle at 20% 50%, rgba(255, 20, 20, 0.1) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(255, 140, 0, 0.1) 0%, transparent 50%);
    background-attachment: fixed;
    padding: 2rem;
  }

  /* Header */
  .dash-header {
    position: relative;
    text-align: center;
    margin-bottom: 3rem;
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
    letter-spacing: 0.2em;
    text-transform: uppercase;
    position: relative;
    z-index: 1;
    text-shadow:
      0 0 20px rgba(255, 50, 0, 0.8),
      0 0 40px rgba(255, 100, 0, 0.6),
      0 0 60px rgba(255, 50, 0, 0.4);
    animation: glow 2s ease-in-out infinite alternate;
    margin: 0;
  }

  .title-status {
    color: #ff3200;
  }

  .title-monitor {
    color: #ff8c00;
  }

  .subtitle {
    font-size: 0.9rem;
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

  /* Sync Info */
  .sync-info {
    display: flex;
    justify-content: center;
    gap: 3rem;
    margin-bottom: 3rem;
    flex-wrap: wrap;
  }

  .info-box {
    text-align: center;
    padding: 1rem 2rem;
    background: rgba(255, 50, 0, 0.1);
    border: 2px solid #ff3200;
    border-radius: 10px;
    box-shadow: 0 0 20px rgba(255, 50, 0, 0.3);
  }

  .info-label {
    font-size: 0.8rem;
    letter-spacing: 0.2em;
    color: #888;
    margin-bottom: 0.5rem;
  }

  .info-value {
    font-family: 'Orbitron', sans-serif;
    font-size: 1.5rem;
    font-weight: 700;
    color: #0f0;
    text-shadow: 0 0 15px rgba(0, 255, 0, 0.6);
  }

  /* Stores Grid */
  .stores-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    gap: 2rem;
    margin-bottom: 3rem;
    max-width: 1400px;
    margin-left: auto;
    margin-right: auto;
  }

  .store-card {
    position: relative;
    background: linear-gradient(135deg, #1a1a2e 0%, #0a0a0f 100%);
    border: 2px solid #ff3200;
    border-radius: 15px;
    padding: 2rem;
    box-shadow:
      0 10px 40px rgba(0, 0, 0, 0.5),
      0 0 50px rgba(255, 50, 0, 0.2);
    transition: all 0.3s ease;
  }

  .store-card:hover {
    transform: translateY(-5px);
    box-shadow:
      0 15px 50px rgba(0, 0, 0, 0.5),
      0 0 80px rgba(255, 50, 0, 0.4);
  }

  .card-glow {
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at center, rgba(255, 50, 0, 0.1) 0%, transparent 70%);
    border-radius: 15px;
    pointer-events: none;
  }

  /* Traffic Light */
  .traffic-light {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    margin-bottom: 1.5rem;
    position: relative;
    z-index: 1;
  }

  .light {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    position: relative;
    border: 3px solid currentColor;
  }

  .light-pulse {
    position: absolute;
    inset: -5px;
    border-radius: 50%;
    animation: pulse-ring 1.5s ease-out infinite;
  }

  @keyframes pulse-ring {
    from {
      box-shadow: 0 0 0 0 currentColor;
    }
    to {
      box-shadow: 0 0 0 15px transparent;
    }
  }

  .status-label {
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    letter-spacing: 0.1em;
    font-size: 0.9rem;
  }

  /* Store Info */
  .store-info {
    position: relative;
    z-index: 1;
  }

  .store-name {
    font-family: 'Orbitron', sans-serif;
    font-size: 1.3rem;
    font-weight: 700;
    margin: 0 0 1rem 0;
    color: #fff;
    text-shadow: 0 0 10px rgba(255, 140, 0, 0.5);
  }

  .store-details {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }

  .detail {
    display: flex;
    justify-content: space-between;
    font-size: 0.9rem;
  }

  .detail .label {
    color: #888;
    letter-spacing: 0.05em;
  }

  .detail .value {
    color: #0f0;
    font-weight: 700;
  }

  .error-message {
    margin-top: 1rem;
    padding: 1rem;
    background: rgba(255, 100, 0, 0.1);
    border: 1px solid #fa0;
    border-radius: 8px;
    color: #fa0;
    font-size: 0.85rem;
    position: relative;
    z-index: 1;
  }

  /* Loading */
  .loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 400px;
    gap: 2rem;
  }

  .spinner {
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

  .loading p {
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    letter-spacing: 0.2em;
    color: #ff8c00;
  }

  /* Error */
  .error {
    text-align: center;
    padding: 2rem;
    background: rgba(255, 0, 0, 0.1);
    border: 2px solid #f00;
    border-radius: 10px;
    color: #f00;
  }

  /* Summary */
  .summary {
    display: flex;
    justify-content: center;
    gap: 3rem;
    margin-bottom: 3rem;
    flex-wrap: wrap;
  }

  .summary-stat {
    text-align: center;
  }

  .stat-number {
    font-family: 'Orbitron', sans-serif;
    font-size: 3rem;
    font-weight: 900;
    color: #ff8c00;
    text-shadow: 0 0 20px rgba(255, 140, 0, 0.6);
    line-height: 1;
  }

  .stat-label {
    font-size: 0.8rem;
    letter-spacing: 0.2em;
    color: #888;
    text-transform: uppercase;
    margin-top: 0.5rem;
  }

  /* Controls */
  .controls {
    display: flex;
    justify-content: center;
    gap: 1rem;
    position: sticky;
    bottom: 2rem;
  }

  .refresh-btn {
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    color: #fff;
    border: none;
    padding: 1rem 2rem;
    border-radius: 30px;
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    font-size: 1rem;
    letter-spacing: 0.1em;
    cursor: pointer;
    box-shadow: 0 5px 25px rgba(255, 50, 0, 0.4);
    transition: all 0.3s ease;
  }

  .refresh-btn:hover:not(:disabled) {
    transform: translateY(-3px);
    box-shadow: 0 8px 35px rgba(255, 50, 0, 0.6);
  }

  .refresh-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  @media (max-width: 768px) {
    .stores-grid {
      grid-template-columns: 1fr;
    }

    .title {
      font-size: 2rem;
    }

    .sync-info {
      gap: 1rem;
    }

    .info-box {
      flex: 1;
      min-width: 200px;
    }
  }
</style>
