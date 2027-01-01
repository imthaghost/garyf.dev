// Middleware
 e.Use(middleware.Logger()) // Logger 
 e.Use(middleware.Recover()) // Recover
// CORS
e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
  AllowOrigins: []string{"*"},
  AllowMethods: []string{echo.GET, echo.HEAD, echo.PUT, echo.PATCH,    echo.POST, echo.DELETE},
 }))