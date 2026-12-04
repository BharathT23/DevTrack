
import { useState } from "react";
import { CalendarDays, GripVertical, LayoutGrid } from "lucide-react";
import "./Kanban.css";

const columns = [
  { id: "TODO", title: "To Do" },
  { id: "IN_PROGRESS", title: "In Progress" },
  { id: "COMPLETED", title: "Completed" },
];

function Kanban({ tasks, isAdmin, onStatusChange }) {
  const [draggedTask, setDraggedTask] = useState(null);
  const [savingTask, setSavingTask] = useState(null);

  const handleDrop = async (status) => {
    if (!isAdmin || !draggedTask || draggedTask.status === status) {
      setDraggedTask(null);
      return;
    }

    const task = draggedTask;
    setDraggedTask(null);
    setSavingTask(task.id);

    try {
      await onStatusChange(task, status);
    } finally {
      setSavingTask(null);
    }
  };

  return (
    <div className="kanban-board">
      {columns.map((column) => {
        const columnTasks = tasks.filter(
          (task) => task.status === column.id ||
            (column.id === "COMPLETED" && task.status === "DONE")
        );

        return (
          <div
            className="kanban-column"
            key={column.id}
            onDragOver={(e) => {
              if (isAdmin) e.preventDefault();
            }}
            onDrop={() => handleDrop(column.id)}
          >
            <div className="kanban-column-heading">
              <div>
                <span className={`kanban-dot ${column.id.toLowerCase()}`} />
                <h3>{column.title}</h3>
              </div>
              <span className="kanban-count">{columnTasks.length}</span>
            </div>

            <div className="kanban-cards">
              {columnTasks.length === 0 && (
                <div className="kanban-empty">
                  No tasks in this column
                </div>
              )}

              {columnTasks.map((task) => (
                <div
                  className={`kanban-card ${
                    draggedTask?.id === task.id ? "dragging" : ""
                  }`}
                  key={task.id}
                  draggable={isAdmin && savingTask !== task.id}
                  onDragStart={() => setDraggedTask(task)}
                  onDragEnd={() => setDraggedTask(null)}
                >
                  <div className="kanban-card-top">
                    <span className={`priority ${task.priority?.toLowerCase()}`}>
                      {task.priority || "MEDIUM"}
                    </span>

                    {isAdmin && (
                      <GripVertical size={17} className="kanban-grip" />
                    )}
                  </div>

                  <h4>{task.title}</h4>

                  <p>{task.description || "No description provided."}</p>

                  <div className="kanban-card-footer">
                    <span>
                      <CalendarDays size={14} />
                      {task.dueDate || "No due date"}
                    </span>

                    {savingTask === task.id && (
                      <small>Saving...</small>
                    )}
                  </div>

                  {task.project?.name && (
                    <div className="kanban-project">
                      <LayoutGrid size={13} />
                      {task.project.name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Kanban;
