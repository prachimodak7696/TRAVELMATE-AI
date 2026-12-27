import React, { useState } from "react";
import { AgentTrace } from "../types";
import { Cpu, CheckCircle2, ChevronDown, ChevronUp, Clock, Sparkles } from "lucide-react";

interface Props {
  traces: AgentTrace[];
  isRealtimeRunning?: boolean;
  currentRunningAgent?: string | null;
}

export const AgentExecutionBadge: React.FC<Props> = ({
  traces,
  isRealtimeRunning,
  currentRunningAgent
}) => {
  const [expanded, setExpanded] = useState<boolean>(false);

  if (!traces || traces.length === 0) {
    if (isRealtimeRunning && currentRunningAgent) {
      return (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2 text-teal-800 text-xs font-semibold">
            <Cpu className="w-4 h-4 animate-spin text-teal-600" />
            <span>Agent Orchestration: {currentRunningAgent}...</span>
          </div>
          <span className="text-[10px] bg-teal-600 text-white font-bold px-2 py-0.5 rounded-full">
            LangGraph Active
          </span>
        </div>
      );
    }
    return null;
  }

  const totalTime = traces.reduce((acc, t) => acc + (t.execution_time_ms || 0), 0);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-soft transition-all">
      <div 
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Multi-Agent Workflow Trace
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                {traces.length} Agents Coordinated
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Total orchestration compute: {totalTime.toFixed(1)} ms
            </p>
          </div>
        </div>

        <button className="text-slate-400 hover:text-slate-600 p-1">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded Agent List */}
      {expanded && (
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
          {traces.map((trace, idx) => (
            <div 
              key={idx}
              className="p-2.5 rounded-xl bg-slate-50 border border-slate-150 flex items-start justify-between text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                  <span>{trace.agent}</span>
                  <span className="text-[10px] font-medium text-slate-400">
                    ({trace.execution_time_ms} ms)
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 pl-3">
                  {trace.summary}
                </p>
              </div>

              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {trace.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
