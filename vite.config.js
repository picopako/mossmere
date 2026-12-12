import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: { hmr: false, allowedHosts: ['.preview.chatgpt.site'], port: 3000, strictPort: true },
  preview: { allowedHosts: ['.preview.chatgpt.site'], port: 3000, strictPort: true },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          histories: ['./src/sagaIndex.js','./src/townArchive.js','./src/sagaSheet.js'],
          score: ['./src/audio.js'],
          wonders: ['./src/aerieWorld.js','./src/gardenWorld.js','./src/troupeWorld.js','./src/horizon.js'],
          interiors: ['./src/skySanctum.js','./src/undersea.js','./src/soundings.js','./src/tideVault.js','./src/denmarks.js','./src/guildHall.js','./src/inside.js','./src/streets.js','./src/pageantry.js','./src/wildlifeWorld.js'],
          sky: ['./src/skyVoyage.js','./src/skyWhale.js','./src/skyCity.js','./src/skyHarbor.js','./src/reweaveWorld.js'],
          valley: ['./src/village.js','./src/landmarks.js','./src/valley.js'],
          diorama: ['./src/underRooms.js','./src/underCavern.js','./src/harbour.js','./src/fleet.js']
        }
      }
    }
  }
})
