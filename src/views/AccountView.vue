<template>
  <div>
    <div class="max-w-4xl mx-auto py-8">
      <h1 class="text-3xl font-bold tracking-tight text-slate-900 font-serif-display mb-6">User Profile</h1>
      
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div class="md:col-span-1 space-y-1">
           <a href="#" class="block px-3 py-2 rounded-md bg-emerald-50 text-emerald-700 font-medium text-sm">Personal Info</a>
           <a href="#" class="block px-3 py-2 rounded-md text-slate-600 hover:bg-slate-50 font-medium text-sm">Security</a>
           <a href="#" class="block px-3 py-2 rounded-md text-slate-600 hover:bg-slate-50 font-medium text-sm">Connected Apps</a>
        </div>

        <div class="md:col-span-3 space-y-6">
          <div class="bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
            <div class="flex items-center gap-6 mb-8">
              <div class="h-24 w-24 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center text-emerald-600 shadow-inner border border-emerald-200">
                <span class="text-4xl font-bold uppercase">{{ authStore.user?.name?.charAt(0) || 'U' }}</span>
              </div>
              <div>
                <h2 class="text-2xl font-bold text-slate-900">{{ authStore.user?.name || 'Unknown' }}</h2>
                <p class="text-sm text-slate-500 mb-2">{{ authStore.user?.email || 'user@docforge.app' }}</p>
                <div class="flex gap-2">
                  <button class="text-xs border border-slate-200 bg-white shadow-sm rounded-md px-3 py-1.5 font-medium hover:bg-slate-50">Upload avatar</button>
                  <button class="text-xs text-red-600 rounded-md font-medium hover:bg-red-50 px-3 py-1.5 transition">Remove</button>
                </div>
              </div>
            </div>
            
            <form class="space-y-5 border-t border-slate-100 pt-6">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Full Name</label>
                  <input type="text" :value="authStore.user?.name" class="w-full text-sm border border-slate-200 rounded-md px-3 py-2 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Email Address</label>
                  <input type="email" :value="authStore.user?.email" class="w-full bg-slate-50 cursor-not-allowed text-sm border border-slate-200 rounded-md px-3 py-2" readonly />
                </div>
              </div>
              
              <div>
                <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Job Title</label>
                <input type="text" placeholder="e.g. Software Engineer" class="w-full text-sm border border-slate-200 rounded-md px-3 py-2 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
              </div>
              
              <div class="pt-4 flex justify-end">
                <button type="button" class="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm px-5 py-2 rounded-lg shadow-sm transition">Update Profile</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
</script>