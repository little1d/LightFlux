//! Request validation for the chat bridge.
//!
//! Everything that crosses from the webview is checked against the shape the
//! provider API accepts before it is forwarded: ids, dates, tool names and
//! arguments, the loopback request, and chat history entries.

use serde_json::Value;

fn allowed_keys(value: &Value, allowed: &[&str]) -> bool {
    value
        .as_object()
        .is_some_and(|object| object.keys().all(|key| allowed.contains(&key.as_str())))
}

fn valid_id(value: &Value) -> bool {
    value.as_str().is_some_and(|id| {
        !id.is_empty()
            && id.len() <= 200
            && id
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'_' | b'-'))
    })
}

fn valid_date(value: &Value) -> bool {
    value.as_str().is_some_and(|date| {
        let bytes = date.as_bytes();
        bytes.len() == 10
            && bytes[4] == b'-'
            && bytes[7] == b'-'
            && bytes
                .iter()
                .enumerate()
                .all(|(index, byte)| matches!(index, 4 | 7) || byte.is_ascii_digit())
            && date[5..7]
                .parse::<u8>()
                .is_ok_and(|month| (1..=12).contains(&month))
            && date[8..10]
                .parse::<u8>()
                .is_ok_and(|day| (1..=31).contains(&day))
    })
}

fn valid_priority(value: &Value) -> bool {
    matches!(value.as_str(), Some("none" | "low" | "medium" | "high"))
}

pub(crate) fn valid_scheduled_time(value: &Value) -> bool {
    value.is_null()
        || value.as_str().is_some_and(|time| {
            let bytes = time.as_bytes();
            bytes.len() == 5
                && bytes[2] == b':'
                && [bytes[0], bytes[1], bytes[3], bytes[4]]
                    .iter()
                    .all(u8::is_ascii_digit)
                && (bytes[0] - b'0') * 10 + (bytes[1] - b'0') <= 23
                && (bytes[3] - b'0') * 10 + (bytes[4] - b'0') <= 59
        })
}

fn valid_tool_name(value: &Value) -> bool {
    matches!(
        value.as_str(),
        Some("search_tasks" | "list_projects" | "create_task" | "change_task")
    )
}

fn valid_tool_arguments(name: &str, arguments: &str) -> bool {
    if arguments.len() > 16_000 {
        return false;
    }
    let Ok(value) = serde_json::from_str::<Value>(arguments) else {
        return false;
    };
    let Some(args) = value.as_object() else {
        return false;
    };
    let allowed: &[&str] = match name {
        "search_tasks" => &["query", "project", "scheduledDate", "status"],
        "list_projects" => &["query"],
        "create_task" => &[
            "title",
            "scheduledDate",
            "scheduledTime",
            "priority",
            "project",
        ],
        "change_task" => &[
            "task",
            "action",
            "title",
            "scheduledDate",
            "scheduledTime",
            "priority",
            "project",
        ],
        _ => return false,
    };
    if args.keys().any(|key| !allowed.contains(&key.as_str()))
        || args.iter().any(|(key, value)| match key.as_str() {
            "scheduledDate" => !valid_date(value),
            "scheduledTime" => !valid_scheduled_time(value),
            "priority" => !valid_priority(value),
            "status" => !matches!(
                value.as_str(),
                Some("active" | "completed" | "trash" | "all")
            ),
            "action" => !matches!(
                value.as_str(),
                Some("update" | "complete" | "reopen" | "trash" | "restore" | "delete")
            ),
            _ => !value
                .as_str()
                .is_some_and(|text| !text.trim().is_empty() && text.len() <= 500),
        })
    {
        return false;
    }
    if name == "create_task" && !args.get("title").is_some_and(|value| value.is_string()) {
        return false;
    }
    if name == "change_task" {
        let Some(action) = args.get("action").and_then(Value::as_str) else {
            return false;
        };
        if !args.get("task").is_some_and(|value| value.is_string()) {
            return false;
        }
        let changes = args
            .keys()
            .filter(|key| !matches!(key.as_str(), "task" | "action"))
            .count();
        if (action == "update") != (changes > 0) {
            return false;
        }
    }
    true
}

fn valid_local_request(value: &Value) -> bool {
    if !allowed_keys(value, &["method", "path", "body", "idempotencyKey"])
        || value["method"] != "POST"
        || !value["idempotencyKey"]
            .as_str()
            .is_some_and(|key| !key.trim().is_empty() && key.len() <= 200)
    {
        return false;
    }
    let Some(path) = value["path"].as_str() else {
        return false;
    };
    let Some(body) = value["body"].as_object() else {
        return false;
    };
    let create = path
        .strip_prefix("/api/v1/projects/")
        .and_then(|rest| rest.strip_suffix("/tasks"))
        .is_some_and(|id| !id.is_empty() && !id.contains('/'));
    let mutation = path
        .strip_prefix("/api/v1/tasks/")
        .and_then(|rest| rest.strip_suffix("/mutations"))
        .is_some_and(|id| !id.is_empty() && !id.contains('/'));
    if create {
        return body.keys().all(|key| {
            matches!(
                key.as_str(),
                "title" | "scheduledDate" | "scheduledTime" | "priority"
            )
        }) && body
            .get("title")
            .and_then(Value::as_str)
            .is_some_and(|title| !title.trim().is_empty() && title.len() <= 500)
            && body.get("scheduledDate").is_some_and(valid_date)
            && body.get("scheduledTime").is_none_or(valid_scheduled_time)
            && body.get("priority").is_some_and(valid_priority);
    }
    if !mutation
        || !body
            .keys()
            .all(|key| matches!(key.as_str(), "action" | "expectedVersion" | "changes"))
        || !body
            .get("expectedVersion")
            .and_then(Value::as_u64)
            .is_some_and(|version| version > 0)
    {
        return false;
    }
    let Some(action) = body.get("action").and_then(Value::as_str) else {
        return false;
    };
    if action != "task.update" {
        return matches!(
            action,
            "task.complete" | "task.reopen" | "task.trash" | "task.restore" | "task.delete"
        ) && !body.contains_key("changes");
    }
    let Some(changes) = body.get("changes").and_then(Value::as_object) else {
        return false;
    };
    !changes.is_empty()
        && changes.iter().all(|(key, value)| match key.as_str() {
            "title" | "projectId" => value
                .as_str()
                .is_some_and(|text| !text.trim().is_empty() && text.len() <= 500),
            "scheduledDate" => valid_date(value),
            "scheduledTime" => valid_scheduled_time(value),
            "priority" => valid_priority(value),
            _ => false,
        })
}

pub(crate) fn valid_history_tool(value: &Value) -> bool {
    if !allowed_keys(
        value,
        &["call", "status", "request", "output", "mutationId"],
    ) {
        return false;
    }
    let call = &value["call"];
    let Some(name) = call["name"].as_str() else {
        return false;
    };
    if !allowed_keys(call, &["id", "name", "arguments"])
        || !valid_id(&call["id"])
        || !valid_tool_name(&call["name"])
        || !call["arguments"]
            .as_str()
            .is_some_and(|arguments| valid_tool_arguments(name, arguments))
    {
        return false;
    }
    let Some(status) = value["status"].as_str() else {
        return false;
    };
    matches!(
        status,
        "pending" | "confirmed" | "done" | "cancelled" | "undone"
    ) && !value
        .get("request")
        .is_some_and(|request| !valid_local_request(request))
        && !value
            .get("output")
            .is_some_and(|output| !output.as_str().is_some_and(|text| text.len() <= 100_000))
        && !value.get("mutationId").is_some_and(|id| !id.is_string())
        && !(status == "confirmed" && value.get("request").is_none())
        && !(matches!(status, "done" | "cancelled" | "undone")
            && !value.get("output").is_some_and(Value::is_string))
}

pub(crate) fn valid_request_body(body: &Value) -> bool {
    let tools = body.get("tools");
    allowed_keys(
        body,
        &[
            "model",
            "messages",
            "stream",
            "tools",
            "parallel_tool_calls",
        ],
    ) && body["model"].is_string()
        && body["messages"].is_array()
        && body["stream"] == true
        && !tools.is_some_and(|tools| {
            !tools.as_array().is_some_and(|items| {
                items.len() == 4
                    && items.iter().all(|tool| {
                        tool["type"] == "function" && valid_tool_name(&tool["function"]["name"])
                    })
            })
        })
        && !(tools.is_some() && body.get("parallel_tool_calls") != Some(&Value::Bool(false)))
        && !(tools.is_none() && body.get("parallel_tool_calls").is_some())
        && body.to_string().len() <= 1_000_000
}
