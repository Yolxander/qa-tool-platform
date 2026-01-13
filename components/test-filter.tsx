"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TestStatus } from "./test-status-badge"

export interface TestFilters {
  search: string
  suiteId: string | null
  status: TestStatus | null
  environment: string | null
}

interface TestFilterProps {
  filters: TestFilters
  onFiltersChange: (filters: TestFilters) => void
  suites: Array<{ id: string; name: string }>
}

export function TestFilter({ filters, onFiltersChange, suites }: TestFilterProps) {
  const handleSearchChange = (value: string) => {
    onFiltersChange({ ...filters, search: value })
  }

  const handleSuiteChange = (value: string) => {
    onFiltersChange({ ...filters, suiteId: value === 'all' ? null : value })
  }

  const handleStatusChange = (value: string) => {
    onFiltersChange({ ...filters, status: value === 'all' ? null : value as TestStatus })
  }

  const handleEnvironmentChange = (value: string) => {
    onFiltersChange({ ...filters, environment: value === 'all' ? null : value })
  }

  return (
    <div className="flex flex-col gap-4 p-4 border-b">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Label htmlFor="search" className="sr-only">
            Search tests
          </Label>
          <Input
            id="search"
            placeholder="Search tests..."
            value={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          <Select value={filters.suiteId || 'all'} onValueChange={handleSuiteChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Suites" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Suites</SelectItem>
              {suites.map((suite) => (
                <SelectItem key={suite.id} value={suite.id}>
                  {suite.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.status || 'all'} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="passed">Passed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="skipped">Skipped</SelectItem>
              <SelectItem value="running">Running</SelectItem>
              <SelectItem value="queued">Queued</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filters.environment || 'all'} onValueChange={handleEnvironmentChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Environment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Environments</SelectItem>
              <SelectItem value="local">Local</SelectItem>
              <SelectItem value="staging">Staging</SelectItem>
              <SelectItem value="production">Production</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
