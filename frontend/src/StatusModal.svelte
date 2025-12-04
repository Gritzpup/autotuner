<script>
  import { onMount } from 'svelte';

  export let isOpen = false;

  const API_URL = 'http://localhost:8351/api';

  let sales = [];
  let loading = true;
  let error = null;
  let refreshInterval;

  onMount(async () => {
    if (isOpen) {
      await fetchSales();
    }
    refreshInterval = setInterval(fetchSales, 30000);

    return () => {
      if (refreshInterval) clearInterval(refreshInterval);
    };
  });

  async function fetchSales() {
    try {
      const salesRes = await fetch(`${API_URL}/prices/sales`);
      const data = await salesRes.json();

      sales = data.sales || [];
      loading = false;
    } catch (err) {
      error = err.message;
      loading = false;
    }
  }

  function closeModal() {
    isOpen = false;
  }
</script>

{#if isOpen}
  <!-- Modal Overlay -->
  <div class="modal-overlay" on:click={closeModal}></div>

  <!-- Modal -->
  <div class="modal">
    <!-- Header -->
    <div class="modal-header">
      <h2>SALES & DEALS 🔥</h2>
      <button class="close-btn" on:click={closeModal}>✕</button>
    </div>

    <!-- Content -->
    <div class="modal-content">
      {#if loading}
        <div class="loading">
          <div class="spinner"></div>
          <p>LOADING DEALS...</p>
        </div>
      {:else if error}
        <div class="error">
          <p>⚠️ Error: {error}</p>
        </div>
      {:else if sales.length === 0}
        <div class="no-sales">
          <p>💤 No sales detected yet</p>
          <p style="font-size: 0.85rem; color: #888;">Track prices to find deals!</p>
        </div>
      {:else}
        <!-- Sales List -->
        <div class="sales-list">
          {#each sales as sale (sale.partId)}
            <div class="sale-item">
              <div class="sale-badge">{sale.percentOff}% OFF</div>
              <div class="sale-info">
                <div class="sale-title">{sale.partId}</div>
                <div class="price-info">
                  <span class="original-price">${sale.previousPrice}</span>
                  <span class="current-price">${sale.currentPrice}</span>
                  <span class="savings">Save ${sale.savings}</span>
                </div>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <!-- Footer -->
    <div class="modal-footer">
      <button class="refresh-btn" on:click={fetchSales} disabled={loading}>
        {loading ? 'LOADING...' : '🔄 REFRESH'}
      </button>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.8);
    backdrop-filter: blur(5px);
    z-index: 999;
    animation: fadeIn 0.3s ease;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .modal {
    position: fixed;
    bottom: 100px;
    right: 20px;
    width: 90vw;
    max-width: 500px;
    max-height: 80vh;
    background: linear-gradient(135deg, #1a1a2e 0%, #0a0a0f 100%);
    border: 2px solid #ff3200;
    border-radius: 15px;
    box-shadow:
      0 20px 60px rgba(0, 0, 0, 0.7),
      0 0 80px rgba(255, 50, 0, 0.3);
    z-index: 1000;
    display: flex;
    flex-direction: column;
    animation: slideUp 0.4s ease;
  }

  @keyframes slideUp {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.5rem;
    border-bottom: 1px solid #ff3200;
    background: rgba(255, 50, 0, 0.05);
  }

  .modal-header h2 {
    font-family: 'Orbitron', sans-serif;
    font-size: 1.3rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    margin: 0;
    text-shadow: 0 0 10px rgba(255, 140, 0, 0.5);
  }

  .close-btn {
    background: transparent;
    border: 2px solid #ff3200;
    color: #ff3200;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    font-size: 1.5rem;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: #ff3200;
    color: #000;
    box-shadow: 0 0 20px rgba(255, 50, 0, 0.6);
  }

  .modal-content {
    flex: 1;
    overflow-y: auto;
    padding: 1.5rem;
  }

  .loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    gap: 1rem;
  }

  .spinner {
    width: 40px;
    height: 40px;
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
    letter-spacing: 0.1em;
    color: #ff8c00;
  }

  .error {
    text-align: center;
    padding: 1.5rem;
    background: rgba(255, 0, 0, 0.1);
    border: 1px solid #f00;
    border-radius: 8px;
    color: #f00;
  }

  .no-sales {
    text-align: center;
    padding: 2rem;
    color: #888;
  }

  .no-sales p {
    margin: 0.5rem 0;
    font-size: 0.9rem;
  }

  .sales-list {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    max-height: 500px;
    overflow-y: auto;
  }

  .sales-list::-webkit-scrollbar {
    width: 6px;
  }

  .sales-list::-webkit-scrollbar-track {
    background: #1a1a2e;
  }

  .sales-list::-webkit-scrollbar-thumb {
    background: #ff3200;
    border-radius: 3px;
  }

  .sale-item {
    display: grid;
    grid-template-columns: 80px 1fr;
    gap: 1rem;
    padding: 1rem;
    background: rgba(255, 50, 0, 0.1);
    border: 2px solid rgba(0, 255, 0, 0.3);
    border-radius: 8px;
    transition: all 0.2s ease;
  }

  .sale-item:hover {
    background: rgba(255, 50, 0, 0.15);
    border-color: #00ff00;
    box-shadow: 0 0 15px rgba(0, 255, 0, 0.2);
  }

  .sale-badge {
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    color: #fff;
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    font-size: 1.1rem;
    border-radius: 6px;
    min-height: 60px;
    box-shadow: 0 0 15px rgba(255, 50, 0, 0.5);
  }

  .sale-info {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .sale-title {
    font-weight: 600;
    font-size: 0.9rem;
    color: #0f0;
    margin-bottom: 0.5rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .price-info {
    display: flex;
    gap: 0.8rem;
    align-items: center;
    font-size: 0.8rem;
  }

  .original-price {
    color: #888;
    text-decoration: line-through;
  }

  .current-price {
    color: #0f0;
    font-weight: 700;
    font-size: 0.9rem;
  }

  .savings {
    color: #ff8c00;
    font-weight: 600;
  }

  .modal-footer {
    padding: 1rem 1.5rem;
    border-top: 1px solid #ff3200;
    background: rgba(255, 50, 0, 0.05);
  }

  .refresh-btn {
    width: 100%;
    background: linear-gradient(135deg, #ff3200 0%, #ff8c00 100%);
    color: #fff;
    border: none;
    padding: 0.8rem 1rem;
    border-radius: 6px;
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    font-size: 0.8rem;
    letter-spacing: 0.05em;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .refresh-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 5px 20px rgba(255, 50, 0, 0.4);
  }

  .refresh-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  @media (max-width: 640px) {
    .modal {
      bottom: 80px;
      right: 10px;
      left: 10px;
      max-width: none;
    }

    .sale-item {
      grid-template-columns: 60px 1fr;
    }
  }
</style>
