<template>
  <div>
    <div class="max-w-4xl mx-auto py-8">
      <h1 class="text-3xl font-bold tracking-tight text-slate-900 font-serif-display mb-6">Global Settings</h1>
      
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div class="md:col-span-1 space-y-1">
           <a href="#" class="block px-3 py-2 rounded-md bg-blue-50 text-blue-700 font-medium text-sm">General</a>
           <a href="#" class="block px-3 py-2 rounded-md text-slate-600 hover:bg-slate-50 font-medium text-sm">Appearance</a>
           <a href="#" class="block px-3 py-2 rounded-md text-slate-600 hover:bg-slate-50 font-medium text-sm">Notifications</a>
        </div>

        <div class="md:col-span-3 space-y-6">
          <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 class="text-lg font-semibold text-slate-800 mb-4 border-b border-slate-100 pb-2">Application Preferences</h2>
            <div class="space-y-4">
              <div class="flex items-center justify-between">
                 <div>
                   <h4 class="text-sm font-medium text-slate-900">Dense UI</h4>
                   <p class="text-xs text-slate-500">Reduce spacing to fit more information on screen.</p>
                 </div>
                 <div class="h-6 w-11 rounded-full bg-slate-200 relative cursor-pointer">
                    <div class="h-5 w-5 rounded-full bg-white absolute top-0.5 left-0.5 shadow-sm"></div>
                 </div>
              </div>
              <div class="flex items-center justify-between">
                 <div>
                   <h4 class="text-sm font-medium text-slate-900">Start Page</h4>
                   <p class="text-xs text-slate-500">Choose where you land when you log in.</p>
                 </div>
                 <select class="text-sm border border-slate-200 rounded-md px-3 py-1.5 outline-none focus:ring-1 focus:ring-blue-500">
                    <option>Dashboard</option>
                    <option>Last visited space</option>
                 </select>
              </div>
            </div>
            <div class="mt-6 flex justify-end">
               <button class="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition">Save Changes</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

</script>