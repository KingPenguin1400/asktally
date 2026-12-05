export async function onRequestPost() {
    return Response.json({
        success: true,
        message: "Function is working!"
    });
}