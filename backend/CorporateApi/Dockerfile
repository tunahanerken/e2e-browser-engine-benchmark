FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Shared/Shared.csproj Shared/
COPY CorporateApi/CorporateApi.csproj CorporateApi/
RUN dotnet restore CorporateApi/CorporateApi.csproj

COPY Shared/ Shared/
COPY CorporateApi/ CorporateApi/
RUN dotnet publish CorporateApi/CorporateApi.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "CorporateApi.dll"]
