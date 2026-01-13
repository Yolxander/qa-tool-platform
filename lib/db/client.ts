import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { TestSuite, TestCase, TestRun, TestResult, TestArtifact } from './schema';

// Lazy initialization of Supabase client to avoid errors at module load time
let supabaseClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (supabaseClient) {
    return supabaseClient;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    // In development, provide helpful error message
    if (process.env.NODE_ENV === 'development') {
      console.error(`
⚠️  Missing Supabase environment variables!

Please create a .env.local file with the following variables:
- NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
- NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
- SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

For local development, run: supabase start
Then copy the values from the output.
      `);
    }
    throw new Error('Missing Supabase environment variables. Please check your .env.local file. See SETUP.md for instructions.');
  }

  supabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return supabaseClient;
}

// Export supabase for backward compatibility
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return getSupabaseClient()[prop as keyof SupabaseClient];
  },
});

// Create Supabase client for client-side operations (with anon key)
export const createSupabaseClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !anonKey) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
    }
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable');
  }
  
  return createClient(supabaseUrl, anonKey);
};

// Database helper functions
export const db = {
  // Test Suites
  async getTestSuites() {
    const { data, error } = await getSupabaseClient()
      .from('test_suites')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as TestSuite[];
  },

  async getTestSuite(id: string) {
    const { data, error } = await getSupabaseClient()
      .from('test_suites')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data as TestSuite;
  },

  async createTestSuite(suite: Omit<TestSuite, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await getSupabaseClient()
      .from('test_suites')
      .insert(suite)
      .select()
      .single();
    if (error) throw error;
    return data as TestSuite;
  },

  async updateTestSuite(id: string, updates: Partial<Omit<TestSuite, 'id' | 'created_at'>>) {
    const { data, error } = await getSupabaseClient()
      .from('test_suites')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as TestSuite;
  },

  // Test Cases
  async getTestCases(suiteId?: string) {
    let query = getSupabaseClient().from('test_cases').select('*');
    if (suiteId) {
      query = query.eq('suite_id', suiteId);
    }
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data as TestCase[];
  },

  async getTestCase(id: string) {
    const { data, error } = await getSupabaseClient()
      .from('test_cases')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data as TestCase;
  },

  async createTestCase(testCase: Omit<TestCase, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await getSupabaseClient()
      .from('test_cases')
      .insert(testCase)
      .select()
      .single();
    if (error) throw error;
    return data as TestCase;
  },

  async updateTestCase(id: string, updates: Partial<Omit<TestCase, 'id' | 'created_at'>>) {
    const { data, error } = await getSupabaseClient()
      .from('test_cases')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as TestCase;
  },

  async deleteTestSuite(id: string) {
    const { error } = await getSupabaseClient()
      .from('test_suites')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async deleteTestCase(id: string) {
    const { error } = await getSupabaseClient()
      .from('test_cases')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Test Runs
  async getTestRuns(filters?: { suiteId?: string; status?: string; limit?: number }) {
    let query = getSupabaseClient().from('test_runs').select('*');
    if (filters?.suiteId) {
      query = query.eq('suite_id', filters.suiteId);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    query = query.order('created_at', { ascending: false });
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    const { data, error } = await query;
    if (error) throw error;
    return data as TestRun[];
  },

  async getTestRun(id: string) {
    const { data, error } = await getSupabaseClient()
      .from('test_runs')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data as TestRun;
  },

  async createTestRun(testRun: Omit<TestRun, 'id' | 'created_at'>) {
    const { data, error } = await getSupabaseClient()
      .from('test_runs')
      .insert(testRun)
      .select()
      .single();
    if (error) throw error;
    return data as TestRun;
  },

  async updateTestRun(id: string, updates: Partial<TestRun>) {
    const { data, error } = await getSupabaseClient()
      .from('test_runs')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as TestRun;
  },

  // Test Results
  async getTestResults(runId: string) {
    const { data, error } = await getSupabaseClient()
      .from('test_results')
      .select('*')
      .eq('run_id', runId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data as TestResult[];
  },

  async createTestResult(result: Omit<TestResult, 'id' | 'created_at'>) {
    const { data, error } = await getSupabaseClient()
      .from('test_results')
      .insert(result)
      .select()
      .single();
    if (error) throw error;
    return data as TestResult;
  },

  async createTestResults(results: Omit<TestResult, 'id' | 'created_at'>[]) {
    const { data, error } = await getSupabaseClient()
      .from('test_results')
      .insert(results)
      .select();
    if (error) throw error;
    return data as TestResult[];
  },

  // Test Artifacts
  async createTestArtifact(artifact: Omit<TestArtifact, 'id' | 'created_at'>) {
    const { data, error } = await getSupabaseClient()
      .from('test_artifacts')
      .insert(artifact)
      .select()
      .single();
    if (error) throw error;
    return data as TestArtifact;
  },
};
