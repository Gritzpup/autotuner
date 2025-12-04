<script>
  import AppShowcase from './AppShowcase.svelte';
  import StatusDashboard from './StatusDashboard.svelte';

  let currentPage = 'showcase';
</script>

<div class="app-container">
  <!-- Navigation -->
  <nav class="app-nav">
    <button
      class="nav-btn {currentPage === 'showcase' ? 'active' : ''}"
      on:click={() => (currentPage = 'showcase')}
    >
      🎬 SHOWCASE
    </button>
    <button
      class="nav-btn {currentPage === 'status' ? 'active' : ''}"
      on:click={() => (currentPage = 'status')}
    >
      📊 STATUS
    </button>
  </nav>

  <!-- Pages -->
  <div class="page-content">
    {#if currentPage === 'showcase'}
      <AppShowcase />
    {:else if currentPage === 'status'}
      <StatusDashboard />
    {/if}
  </div>
</div>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    background: #000;
    color: #fff;
    font-family: 'Rajdhani', sans-serif;
  }

  .app-container {
    width: 100%;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .app-nav {
    position: sticky;
    top: 0;
    z-index: 1000;
    display: flex;
    gap: 0;
    padding: 1rem;
    background: rgba(0, 0, 0, 0.98);
    border-bottom: 2px solid #ff3200;
    box-shadow: 0 0 30px rgba(255, 50, 0, 0.3);
    backdrop-filter: blur(10px);
  }

  .nav-btn {
    background: transparent;
    border: 2px solid #ff3200;
    color: #fff;
    padding: 0.75rem 1.5rem;
    border-radius: 5px;
    font-family: 'Orbitron', sans-serif;
    font-weight: 700;
    font-size: 0.85rem;
    letter-spacing: 0.1em;
    cursor: pointer;
    transition: all 0.3s ease;
    margin-right: 0.5rem;
  }

  .nav-btn:hover {
    background: #ff3200;
    box-shadow: 0 0 20px rgba(255, 50, 0, 0.6);
  }

  .nav-btn.active {
    background: #ff3200;
    box-shadow: 0 0 30px rgba(255, 50, 0, 0.8);
  }

  .page-content {
    flex: 1;
    width: 100%;
  }
</style>
